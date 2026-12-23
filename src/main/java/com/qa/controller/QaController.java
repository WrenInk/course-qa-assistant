package com.qa.controller;

import com.qa.config.QaProperties;
import com.qa.console.WebConsoleDispatcher;
import com.qa.model.ApiResult;
import com.qa.model.ChatRequest;
import com.qa.model.ModelConfigDto;
import com.qa.model.QaSession;
import com.qa.model.SkillInfo;
import com.qa.prompt.PromptTemplates;
import com.qa.service.QaAiService;
import com.qa.service.SessionService;
import com.qa.util.FileExportUtil;
import com.qa.util.InputValidator;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;

/**
 * Web REST 与 SSE 流式控制器
 */
@RestController
@RequestMapping("/api/qa")
public class QaController {

    private final QaAiService qaAiService;
    private final SessionService sessionService;
    private final PromptTemplates promptTemplates;
    private final FileExportUtil fileExportUtil;
    private final InputValidator inputValidator;
    private final WebConsoleDispatcher consoleDispatcher;
    private final QaProperties properties;

    public QaController(QaAiService qaAiService,
                        SessionService sessionService,
                        PromptTemplates promptTemplates,
                        FileExportUtil fileExportUtil,
                        InputValidator inputValidator,
                        WebConsoleDispatcher consoleDispatcher,
                        QaProperties properties) {
        this.qaAiService = qaAiService;
        this.sessionService = sessionService;
        this.promptTemplates = promptTemplates;
        this.fileExportUtil = fileExportUtil;
        this.inputValidator = inputValidator;
        this.consoleDispatcher = consoleDispatcher;
        this.properties = properties;
    }

    /**
     * 获取系统前端初始化元数据（内置 Skill 列表、校验限制）
     */
    @GetMapping("/meta")
    public ApiResult<Map<String, Object>> getMeta() {
        List<SkillInfo> skills = promptTemplates.listSkills();
        return ApiResult.ok(Map.of(
                "skills", skills,
                "defaultSkillId", PromptTemplates.DEFAULT_SKILL_ID,
                "maxQuestionLength", properties.getValidation().getMaxQuestionLength(),
                "maxTitleLength", properties.getValidation().getMaxTitleLength()
        ));
    }

    /**
     * 测试模型连接（前端点击保存/测试后用 Toast 反馈）
     */
    @PostMapping("/test")
    public ApiResult<QaAiService.TestConnectionResult> testConnection(@RequestBody ModelConfigDto config) {
        String err = inputValidator.validateModelConfig(config);
        if (err != null) {
            return ApiResult.fail(err);
        }
        QaAiService.TestConnectionResult result = qaAiService.testConnection(config);
        if (result.connected()) {
            return ApiResult.ok(result.message(), result);
        }
        return ApiResult.fail(result.message());
    }

    /**
     * SSE 流式提问（支持多轮上下文、重试、编辑上一轮重新生成）
     */
    @PostMapping(value = "/ask/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter streamAsk(@RequestBody ChatRequest request) {
        String qErr = inputValidator.validateQuestion(request.getQuestion());
        if (qErr != null) {
            return errorEmitter(qErr);
        }
        String cfgErr = inputValidator.validateModelConfig(request.getModelConfig());
        if (cfgErr != null) {
            return errorEmitter(cfgErr);
        }
        return qaAiService.streamAsk(request);
    }

    /**
     * 获取会话列表
     */
    @GetMapping("/sessions")
    public ApiResult<List<QaSession>> listSessions() {
        return ApiResult.ok(sessionService.listSessions());
    }

    /**
     * 获取单个会话详情（含完整消息记录）
     */
    @GetMapping("/sessions/{sessionId}")
    public ApiResult<QaSession> getSession(@PathVariable String sessionId) {
        QaSession session = sessionService.getSession(sessionId);
        if (session == null) {
            return ApiResult.fail("未找到指定会话");
        }
        return ApiResult.ok(session);
    }

    /**
     * 新建会话（等价于清空对话上下文开启新对话）
     */
    @PostMapping("/sessions")
    public ApiResult<QaSession> createSession(@RequestBody(required = false) Map<String, String> body) {
        String title = body != null ? body.get("title") : null;
        String skillId = body != null ? body.get("skillId") : null;
        QaSession created = sessionService.createSession(title, skillId);
        qaAiService.clearMemory(created.getId());
        return ApiResult.ok("已创建新对话", created);
    }

    /**
     * 重命名会话
     */
    @PutMapping("/sessions/{sessionId}/rename")
    public ApiResult<QaSession> renameSession(@PathVariable String sessionId,
                                              @RequestBody Map<String, String> body) {
        String newTitle = body != null ? body.get("title") : null;
        String err = inputValidator.validateSessionTitle(newTitle);
        if (err != null) {
            return ApiResult.fail(err);
        }
        QaSession updated = sessionService.renameSession(sessionId, newTitle);
        if (updated == null) {
            return ApiResult.fail("会话不存在");
        }
        return ApiResult.ok("重命名成功", updated);
    }

    /**
     * 删除会话（同时清理 ChatMemory 与本地 JSON）
     */
    @DeleteMapping("/sessions/{sessionId}")
    public ApiResult<Void> deleteSession(@PathVariable String sessionId) {
        qaAiService.clearMemory(sessionId);
        boolean deleted = sessionService.deleteSession(sessionId);
        if (!deleted) {
            return ApiResult.fail("会话不存在");
        }
        return ApiResult.ok("会话已删除", null);
    }

    /**
     * 将会话 JSON 导出为本地 .txt 文件并返回文件路径（供前端 Toast 显示）
     */
    @PostMapping("/sessions/{sessionId}/export")
    public ApiResult<Map<String, String>> exportSession(@PathVariable String sessionId) {
        QaSession session = sessionService.getSession(sessionId);
        if (session == null) {
            return ApiResult.fail("会话不存在");
        }
        if (session.getMessages().isEmpty()) {
            return ApiResult.fail("当前会话暂无问答记录，无法导出");
        }
        try {
            FileExportUtil.ExportResult result = fileExportUtil.exportSessionToTxt(session);
            return ApiResult.ok("导出成功", Map.of(
                    "fileName", result.fileName(),
                    "filePath", result.absolutePath()
            ));
        } catch (IOException ex) {
            return ApiResult.fail("导出文件失败：" + ex.getMessage());
        }
    }

    /**
     * 可选：直接通过浏览器下载当前会话的 .txt 文件
     */
    @GetMapping("/sessions/{sessionId}/download")
    public ResponseEntity<byte[]> downloadSession(@PathVariable String sessionId) {
        QaSession session = sessionService.getSession(sessionId);
        if (session == null) {
            return ResponseEntity.notFound().build();
        }
        String content = fileExportUtil.formatSessionAsTxt(session);
        String encodedName = URLEncoder.encode(session.getTitle() + ".txt", StandardCharsets.UTF_8)
                .replace("+", "%20");
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename*=UTF-8''" + encodedName)
                .contentType(new MediaType("text", "plain", StandardCharsets.UTF_8))
                .body(content.getBytes(StandardCharsets.UTF_8));
    }

    /**
     * 网页终端弹窗指令执行接口
     */
    @PostMapping("/console/exec")
    public ApiResult<WebConsoleDispatcher.ConsoleResponse> execConsole(@RequestBody ConsoleExecRequest req) {
        WebConsoleDispatcher.ConsoleResponse response = consoleDispatcher.execute(
                req.getCommand(),
                req.getSessionId(),
                req.getSkillId(),
                req.getModelConfig()
        );
        return ApiResult.ok(response);
    }

    private SseEmitter errorEmitter(String errorMessage) {
        SseEmitter emitter = new SseEmitter(5000L);
        try {
            emitter.send(SseEmitter.event().name("validation_error").data(Map.of("message", errorMessage)));
            emitter.complete();
        } catch (IOException ignored) {
        }
        return emitter;
    }

    public static class ConsoleExecRequest {
        private String command;
        private String sessionId;
        private String skillId;
        private ModelConfigDto modelConfig;

        public String getCommand() {
            return command;
        }

        public void setCommand(String command) {
            this.command = command;
        }

        public String getSessionId() {
            return sessionId;
        }

        public void setSessionId(String sessionId) {
            this.sessionId = sessionId;
        }

        public String getSkillId() {
            return skillId;
        }

        public void setSkillId(String skillId) {
            this.skillId = skillId;
        }

        public ModelConfigDto getModelConfig() {
            return modelConfig;
        }

        public void setModelConfig(ModelConfigDto modelConfig) {
            this.modelConfig = modelConfig;
        }
    }
}
