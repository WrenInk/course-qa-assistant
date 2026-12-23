package com.qa.util;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import com.qa.config.QaProperties;
import com.qa.model.ChatMessage;
import com.qa.model.QaSession;
import com.qa.prompt.PromptTemplates;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Stream;

/**
 * 【文件工具类】
 * 1. 负责会话数据的本地 JSON 持久化（读、写、删、列举）
 * 2. 负责将后端会话 JSON（含 user / model 角色、时间、Skill 等信息）转换为排版规整的本地 .txt 文件
 */
@Component
public class FileExportUtil {

    private static final DateTimeFormatter FILE_TS = DateTimeFormatter.ofPattern("yyyyMMdd_HHmmss");

    private final QaProperties properties;
    private final PromptTemplates promptTemplates;
    private final ObjectMapper objectMapper;

    public FileExportUtil(QaProperties properties, PromptTemplates promptTemplates) {
        this.properties = properties;
        this.promptTemplates = promptTemplates;
        this.objectMapper = new ObjectMapper().enable(SerializationFeature.INDENT_OUTPUT);
    }

    /**
     * 确保目录存在
     */
    private Path ensureDir(String dirPath) throws IOException {
        Path path = Paths.get(dirPath).toAbsolutePath().normalize();
        if (!Files.exists(path)) {
            Files.createDirectories(path);
        }
        return path;
    }

    /**
     * 将会话以 JSON 格式保存到本地磁盘
     */
    public void saveSessionJson(QaSession session) throws IOException {
        Path dir = ensureDir(properties.getStorage().getSessionsDir());
        Path file = dir.resolve(sanitizeFilename(session.getId()) + ".json");
        objectMapper.writeValue(file.toFile(), session);
    }

    /**
     * 加载所有本地已保存的会话（按更新时间倒序）
     */
    public List<QaSession> loadAllSessions() {
        List<QaSession> sessions = new ArrayList<>();
        try {
            Path dir = ensureDir(properties.getStorage().getSessionsDir());
            try (Stream<Path> stream = Files.list(dir)) {
                List<Path> jsonFiles = stream
                        .filter(p -> p.toString().endsWith(".json"))
                        .toList();
                for (Path file : jsonFiles) {
                    try {
                        QaSession session = objectMapper.readValue(file.toFile(), QaSession.class);
                        if (session != null && session.getId() != null) {
                            sessions.add(session);
                        }
                    } catch (IOException ignored) {
                        // 跳过损坏的单个会话文件，避免影响整体启动
                    }
                }
            }
        } catch (IOException ignored) {
            return sessions;
        }
        sessions.sort(Comparator.comparing(
                s -> s.getUpdatedAt() == null ? "" : s.getUpdatedAt(),
                Comparator.reverseOrder()
        ));
        return sessions;
    }

    /**
     * 删除本地会话 JSON 文件
     */
    public void deleteSessionJson(String sessionId) throws IOException {
        Path dir = ensureDir(properties.getStorage().getSessionsDir());
        Path file = dir.resolve(sanitizeFilename(sessionId) + ".json");
        Files.deleteIfExists(file);
    }

    /**
     * 将会话 JSON 内容格式化为本地 .txt 问答记录并保存，返回保存结果
     */
    public ExportResult exportSessionToTxt(QaSession session) throws IOException {
        Path exportDir = ensureDir(properties.getStorage().getExportsDir());
        String safeTitle = sanitizeFilename(session.getTitle());
        if (safeTitle.length() > 24) {
            safeTitle = safeTitle.substring(0, 24);
        }
        String fileName = "qa_" + safeTitle + "_" + LocalDateTime.now().format(FILE_TS) + ".txt";
        Path targetFile = exportDir.resolve(fileName);

        String content = formatSessionAsTxt(session);
        Files.writeString(targetFile, content, StandardCharsets.UTF_8);

        return new ExportResult(fileName, targetFile.toAbsolutePath().toString(), content);
    }

    /**
     * 按后端 JSON 结构（含 user / model 角色与元数据）转为易读的 TXT 文本
     */
    public String formatSessionAsTxt(QaSession session) {
        StringBuilder sb = new StringBuilder();
        sb.append("====================================================================\n");
        sb.append("               智能课程知识点答疑助手 - 问答记录导出                \n");
        sb.append("====================================================================\n");
        sb.append("会话标题：").append(session.getTitle()).append("\n");
        sb.append("会话编号：").append(session.getId()).append("\n");
        sb.append("默认技能：").append(promptTemplates.getSkillName(session.getSkillId())).append("\n");
        sb.append("创建时间：").append(session.getCreatedAt()).append("\n");
        sb.append("导出时间：").append(LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss"))).append("\n");
        sb.append("消息总数：").append(session.getMessages().size()).append(" 条\n");
        sb.append("====================================================================\n\n");

        if (session.getMessages().isEmpty()) {
            sb.append("（当前会话暂无问答记录）\n");
            return sb.toString();
        }

        int round = 0;
        for (ChatMessage msg : session.getMessages()) {
            boolean isUser = "user".equalsIgnoreCase(msg.getRole());
            if (isUser) {
                round++;
                sb.append("--------------------------------------------------------------------\n");
                sb.append(String.format("【第 %d 轮对话】\n", round));
                sb.append("--------------------------------------------------------------------\n");
                sb.append(String.format("[role: user]  提问时间：%s  |  Skill：%s\n",
                        safeStr(msg.getTimestamp()),
                        promptTemplates.getSkillName(msg.getSkillId())));
                sb.append("提问内容：\n");
                sb.append(safeStr(msg.getContent())).append("\n\n");
            } else {
                String statusTag = msg.isDegraded() ? "（服务降级提示）" : "";
                sb.append(String.format("[role: model] 回答时间：%s  |  模型：%s%s\n",
                        safeStr(msg.getTimestamp()),
                        safeStr(msg.getModelName()),
                        statusTag));
                sb.append("AI 回答：\n");
                sb.append(safeStr(msg.getContent())).append("\n\n");
            }
        }
        sb.append("============================== 导出结束 ==============================\n");
        return sb.toString();
    }

    private String sanitizeFilename(String raw) {
        if (raw == null || raw.isBlank()) {
            return "session";
        }
        String cleaned = raw.trim().replaceAll("[\\\\/:*?\"<>|\\s]+", "_");
        return cleaned.isBlank() ? "session" : cleaned;
    }

    private String safeStr(String s) {
        return s == null ? "" : s;
    }

    public record ExportResult(String fileName, String absolutePath, String content) {
    }
}
