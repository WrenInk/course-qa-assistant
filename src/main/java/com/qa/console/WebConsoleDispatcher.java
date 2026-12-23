package com.qa.console;

import com.qa.model.ChatRequest;
import com.qa.model.ModelConfigDto;
import com.qa.model.QaSession;
import com.qa.model.SkillInfo;
import com.qa.prompt.PromptTemplates;
import com.qa.service.QaAiService;
import com.qa.service.SessionService;
import com.qa.util.FileExportUtil;
import com.qa.util.InputValidator;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.util.List;

/**
 * 【控制台主入口调度类】
 * 为网页内弹出的“终端面板”提供经典命令行交互体验，复用同一套 PromptTemplates、QaAiService、SessionService 与 FileExportUtil。
 */
@Component
public class WebConsoleDispatcher {

    private final PromptTemplates promptTemplates;
    private final QaAiService qaAiService;
    private final SessionService sessionService;
    private final FileExportUtil fileExportUtil;
    private final InputValidator inputValidator;

    public WebConsoleDispatcher(PromptTemplates promptTemplates,
                                QaAiService qaAiService,
                                SessionService sessionService,
                                FileExportUtil fileExportUtil,
                                InputValidator inputValidator) {
        this.promptTemplates = promptTemplates;
        this.qaAiService = qaAiService;
        this.sessionService = sessionService;
        this.fileExportUtil = fileExportUtil;
        this.inputValidator = inputValidator;
    }

    public ConsoleResponse execute(String rawCommand, String sessionId, String skillId, ModelConfigDto modelConfig) {
        if (rawCommand == null || rawCommand.isBlank()) {
            return ConsoleResponse.info("请输入指令或课程问题，输入 help 查看菜单。", sessionId, skillId);
        }

        String trimmed = rawCommand.trim();
        String lower = trimmed.toLowerCase();

        if (lower.equals("help") || lower.equals("menu") || lower.equals("?")) {
            return ConsoleResponse.info(buildHelpMenu(skillId), sessionId, skillId);
        }

        if (lower.equals("clear") || lower.equals("cls")) {
            return new ConsoleResponse(true, "", sessionId, skillId, true, false, false, null);
        }

        if (lower.equals("skills")) {
            StringBuilder sb = new StringBuilder("可用 Skill 列表：\n");
            for (SkillInfo info : promptTemplates.listSkills()) {
                String current = info.getId().equals(promptTemplates.resolveSkillId(skillId)) ? " [当前]" : "";
                sb.append(String.format("  - %-18s | %s%s\n    %s\n",
                        info.getId(), info.getName(), current, info.getDescription()));
            }
            sb.append("用法：skill <Skill编号> 切换当前技能");
            return ConsoleResponse.info(sb.toString(), sessionId, skillId);
        }

        if (lower.startsWith("skill ")) {
            String target = trimmed.substring(6).trim();
            if (!promptTemplates.getSkillMap().containsKey(target)) {
                return ConsoleResponse.info("未找到 Skill：" + target + "，请输入 skills 查看可选列表。", sessionId, skillId);
            }
            return new ConsoleResponse(true,
                    "已切换 Skill 为：" + promptTemplates.getSkillName(target) + " (" + target + ")",
                    sessionId, target, false, true, false, null);
        }

        if (lower.equals("new") || lower.startsWith("new ")) {
            String title = lower.equals("new") ? "新对话" : trimmed.substring(4).trim();
            QaSession created = sessionService.createSession(title, skillId);
            qaAiService.clearMemory(created.getId());
            return new ConsoleResponse(true,
                    "已开启新对话（上下文已重置）：" + created.getTitle() + " [" + created.getId().substring(0, 8) + "]",
                    created.getId(), created.getSkillId(), false, true, false, null);
        }

        if (lower.equals("sessions")) {
            List<QaSession> list = sessionService.listSessions();
            if (list.isEmpty()) {
                return ConsoleResponse.info("暂无会话记录，输入 new 或直接提问即可创建。", sessionId, skillId);
            }
            StringBuilder sb = new StringBuilder("当前会话列表（共 " + list.size() + " 条）：\n");
            for (int i = 0; i < list.size(); i++) {
                QaSession s = list.get(i);
                String mark = s.getId().equals(sessionId) ? "*" : " ";
                sb.append(String.format("%s %d. [%s] %s（%d 条消息，更新于 %s）\n",
                        mark, i + 1, s.getId().substring(0, 8), s.getTitle(), s.getMessages().size(), s.getUpdatedAt()));
            }
            return ConsoleResponse.info(sb.toString(), sessionId, skillId);
        }

        if (lower.equals("test")) {
            String cfgErr = inputValidator.validateModelConfig(modelConfig);
            if (cfgErr != null) {
                return ConsoleResponse.info("[配置校验失败] " + cfgErr, sessionId, skillId);
            }
            QaAiService.TestConnectionResult res = qaAiService.testConnection(modelConfig);
            return ConsoleResponse.info(res.message(), sessionId, skillId);
        }

        if (lower.equals("export")) {
            QaSession session = sessionService.getSession(sessionId);
            if (session == null || session.getMessages().isEmpty()) {
                return ConsoleResponse.info("当前会话暂无可导出的问答记录。", sessionId, skillId);
            }
            try {
                FileExportUtil.ExportResult exported = fileExportUtil.exportSessionToTxt(session);
                return new ConsoleResponse(true,
                        "导出成功！\n文件名：" + exported.fileName() + "\n本地路径：" + exported.absolutePath(),
                        sessionId, skillId, false, false, false, exported.absolutePath());
            } catch (IOException ex) {
                return ConsoleResponse.info("导出失败：" + ex.getMessage(), sessionId, skillId);
            }
        }

        // 默认视为课程提问（支持 "ask 问题" 或直接输入问题）
        String question = lower.startsWith("ask ") ? trimmed.substring(4).trim() : trimmed;
        String qErr = inputValidator.validateQuestion(question);
        if (qErr != null) {
            return ConsoleResponse.info("[输入校验拦截] " + qErr, sessionId, skillId);
        }
        String cfgErr = inputValidator.validateModelConfig(modelConfig);
        if (cfgErr != null) {
            return ConsoleResponse.info("[模型配置未就绪] " + cfgErr, sessionId, skillId);
        }

        ChatRequest req = new ChatRequest();
        req.setSessionId(sessionId);
        req.setQuestion(question);
        req.setSkillId(skillId);
        req.setModelConfig(modelConfig);

        QaAiService.SyncAskResult result = qaAiService.askSync(req);
        return new ConsoleResponse(
                result.success(),
                result.modelMessage().getContent(),
                result.sessionId(),
                promptTemplates.resolveSkillId(skillId),
                false,
                true,
                result.degraded(),
                null
        );
    }

    private String buildHelpMenu(String skillId) {
        return """
                ================ 智能课程知识点答疑控制台 ================
                当前 Skill：%s
                默认模式：多轮上下文对话（ChatMemory 已自动启用）

                可用指令：
                  <直接输入问题>   向模型提问（或使用 ask <问题>）
                  skills           查看所有内置 Skill 角色模板
                  skill <id>       切换当前 Skill（如 skill standard_qa）
                  new [标题]       开启新对话（清空上下文）
                  sessions         查看已有会话列表
                  export           将当前会话导出为本地 .txt 文件
                  test             测试当前模型连接
                  clear            清空终端屏幕
                  help             显示本帮助菜单
                =========================================================="""
                .formatted(promptTemplates.getSkillName(skillId));
    }

    public record ConsoleResponse(
            boolean success,
            String output,
            String sessionId,
            String skillId,
            boolean clearScreen,
            boolean syncUi,
            boolean degraded,
            String exportedPath
    ) {
        public static ConsoleResponse info(String output, String sessionId, String skillId) {
            return new ConsoleResponse(true, output, sessionId, skillId, false, false, false, null);
        }
    }
}
