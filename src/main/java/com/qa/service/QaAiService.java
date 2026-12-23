package com.qa.service;

import com.qa.config.QaProperties;
import com.qa.model.ChatMessage;
import com.qa.model.ChatRequest;
import com.qa.model.ModelConfigDto;
import com.qa.model.QaSession;
import com.qa.prompt.PromptTemplates;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.memory.ChatMemory;
import org.springframework.ai.chat.memory.MessageWindowChatMemory;
import org.springframework.ai.chat.messages.AssistantMessage;
import org.springframework.ai.chat.messages.Message;
import org.springframework.ai.chat.messages.UserMessage;
import org.springframework.retry.support.RetryTemplate;
import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;
import reactor.core.Disposable;
import reactor.core.publisher.Flux;
import reactor.util.retry.Retry;

import java.io.IOException;
import java.net.ConnectException;
import java.net.SocketTimeoutException;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.concurrent.TimeoutException;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * 【AI 服务类】
 * 核心职责：
 * 1. 基于 Spring AI ChatMemory 管理多轮对话上下文（含编辑回滚与重载同步）
 * 2. 注入内置 Skill 角色提示词模板
 * 3. 提供 SSE 流式问答与同步问答，内置 HTTP 超时、自动重试与友好降级保护
 * 4. 提供动态模型连通性测试
 */
@Service
public class QaAiService {

    private static final Logger log = LoggerFactory.getLogger(QaAiService.class);

    private final AiClientFactory clientFactory;
    private final PromptTemplates promptTemplates;
    private final SessionService sessionService;
    private final QaProperties properties;
    private final ChatMemory chatMemory;
    private final RetryTemplate retryTemplate;

    public QaAiService(AiClientFactory clientFactory,
                       PromptTemplates promptTemplates,
                       SessionService sessionService,
                       QaProperties properties) {
        this.clientFactory = clientFactory;
        this.promptTemplates = promptTemplates;
        this.sessionService = sessionService;
        this.properties = properties;
        this.chatMemory = MessageWindowChatMemory.builder()
                .maxMessages(properties.getAi().getMaxMemoryMessages())
                .build();
        this.retryTemplate = RetryTemplate.builder()
                .maxAttempts(Math.max(1, properties.getAi().getMaxRetryAttempts()))
                .fixedBackoff(properties.getAi().getRetryBackoffMillis())
                .build();
    }

    /**
     * 测试前端填入的模型连接配置是否可用（带超时与重试）
     */
    public TestConnectionResult testConnection(ModelConfigDto config) {
        long start = System.currentTimeMillis();
        try {
            ChatClient client = clientFactory.getChatClient(config);
            String reply = retryTemplate.execute(ctx -> client.prompt()
                    .user("请只回复“OK”两个字母。")
                    .call()
                    .content());
            long elapsed = System.currentTimeMillis() - start;
            return new TestConnectionResult(true, "模型连接成功（耗时 " + elapsed + " ms）", reply, elapsed);
        } catch (Exception ex) {
            long elapsed = System.currentTimeMillis() - start;
            String reason = classifyException(ex);
            log.warn("模型连接测试失败: {}", reason);
            return new TestConnectionResult(false, "连接失败：" + reason, null, elapsed);
        }
    }

    /**
     * 流式问答（SSE 推送），支持多轮上下文、编辑上一轮回滚、自动重试与友好降级
     */
    public SseEmitter streamAsk(ChatRequest request) {
        long emitterTimeout = (properties.getAi().getReadTimeoutSeconds() + 30L) * 1000L;
        SseEmitter emitter = new SseEmitter(emitterTimeout);

        String skillId = promptTemplates.resolveSkillId(request.getSkillId());
        QaSession session = sessionService.getOrCreateSession(request.getSessionId(), skillId);
        if (request.isReplaceLastTurn()) {
            sessionService.rollbackLastTurn(session);
        }

        // 将持久化会话中的正常历史同步到 Spring AI ChatMemory
        syncMemoryFromSession(session);
        List<Message> historyMessages = chatMemory.get(session.getId());

        String trimmedQuestion = request.getQuestion().trim();
        ChatMessage userMsg = ChatMessage.userMessage(trimmedQuestion, skillId);
        sessionService.appendMessage(session, userMsg);

        // 先推送元数据事件（让前端立刻拿到最新 sessionId、标题和 userMsg）
        sendEventQuietly(emitter, "meta", Map.of(
                "sessionId", session.getId(),
                "sessionTitle", session.getTitle(),
                "skillId", skillId,
                "userMessage", userMsg
        ));

        String systemPrompt = promptTemplates.getSystemPrompt(skillId);
        String modelName = request.getModelConfig().getModelName().trim();
        String baseUrl = request.getModelConfig().getBaseUrl().trim();

        StringBuilder fullReply = new StringBuilder();
        AtomicBoolean finished = new AtomicBoolean(false);

        try {
            ChatClient chatClient = clientFactory.getChatClient(request.getModelConfig());
            long retries = Math.max(0, properties.getAi().getMaxRetryAttempts() - 1);
            Duration backoff = Duration.ofMillis(properties.getAi().getRetryBackoffMillis());

            Flux<String> contentFlux = chatClient.prompt()
                    .system(systemPrompt)
                    .messages(historyMessages)
                    .user(trimmedQuestion)
                    .stream()
                    .content()
                    // 仅在尚未输出任何文本片段前触发自动重试，避免重复片段
                    .retryWhen(Retry.fixedDelay(retries, backoff)
                            .filter(err -> fullReply.isEmpty()));

            Disposable subscription = contentFlux.subscribe(
                    chunk -> {
                        if (chunk != null && !chunk.isEmpty() && !finished.get()) {
                            fullReply.append(chunk);
                            sendEventQuietly(emitter, "chunk", Map.of("content", chunk));
                        }
                    },
                    error -> {
                        if (finished.compareAndSet(false, true)) {
                            handleStreamDegradation(emitter, session, skillId, modelName, baseUrl, error);
                        }
                    },
                    () -> {
                        if (finished.compareAndSet(false, true)) {
                            String answer = fullReply.toString();
                            if (answer.isBlank()) {
                                handleStreamDegradation(emitter, session, skillId, modelName, baseUrl,
                                        new RuntimeException("模型返回了空内容"));
                                return;
                            }
                            // 仅当正常回答成功时写入 ChatMemory，避免降级文案污染记忆
                            chatMemory.add(session.getId(), new UserMessage(trimmedQuestion));
                            chatMemory.add(session.getId(), new AssistantMessage(answer));

                            ChatMessage modelMsg = ChatMessage.modelMessage(answer, skillId, modelName, false);
                            sessionService.appendMessage(session, modelMsg);

                            sendEventQuietly(emitter, "done", Map.of(
                                    "sessionId", session.getId(),
                                    "sessionTitle", session.getTitle(),
                                    "modelMessage", modelMsg
                            ));
                            emitter.complete();
                        }
                    }
            );

            emitter.onCompletion(() -> {
                finished.set(true);
                if (!subscription.isDisposed()) {
                    subscription.dispose();
                }
            });
            emitter.onTimeout(() -> {
                if (finished.compareAndSet(false, true)) {
                    if (!subscription.isDisposed()) {
                        subscription.dispose();
                    }
                    handleStreamDegradation(emitter, session, skillId, modelName, baseUrl,
                            new TimeoutException("SSE 流式响应超时"));
                }
            });
        } catch (Exception ex) {
            if (finished.compareAndSet(false, true)) {
                handleStreamDegradation(emitter, session, skillId, modelName, baseUrl, ex);
            }
        }

        return emitter;
    }

    /**
     * 同步问答（供网页终端面板指令模式使用）
     */
    public SyncAskResult askSync(ChatRequest request) {
        String skillId = promptTemplates.resolveSkillId(request.getSkillId());
        QaSession session = sessionService.getOrCreateSession(request.getSessionId(), skillId);
        if (request.isReplaceLastTurn()) {
            sessionService.rollbackLastTurn(session);
        }

        syncMemoryFromSession(session);
        List<Message> historyMessages = chatMemory.get(session.getId());

        String trimmedQuestion = request.getQuestion().trim();
        ChatMessage userMsg = ChatMessage.userMessage(trimmedQuestion, skillId);
        sessionService.appendMessage(session, userMsg);

        String systemPrompt = promptTemplates.getSystemPrompt(skillId);
        String modelName = request.getModelConfig().getModelName().trim();
        String baseUrl = request.getModelConfig().getBaseUrl().trim();

        try {
            ChatClient chatClient = clientFactory.getChatClient(request.getModelConfig());
            String answer = retryTemplate.execute(ctx -> chatClient.prompt()
                    .system(systemPrompt)
                    .messages(historyMessages)
                    .user(trimmedQuestion)
                    .call()
                    .content());

            if (answer == null || answer.isBlank()) {
                throw new RuntimeException("模型返回内容为空");
            }

            chatMemory.add(session.getId(), new UserMessage(trimmedQuestion));
            chatMemory.add(session.getId(), new AssistantMessage(answer));

            ChatMessage modelMsg = ChatMessage.modelMessage(answer, skillId, modelName, false);
            sessionService.appendMessage(session, modelMsg);
            return new SyncAskResult(true, false, null, session.getId(), modelMsg);
        } catch (Exception ex) {
            String reason = classifyException(ex);
            String fallback = promptTemplates.buildDegradedFallbackMessage(reason, modelName, baseUrl);
            ChatMessage degradedMsg = ChatMessage.modelMessage(fallback, skillId, modelName, true);
            sessionService.appendMessage(session, degradedMsg);
            return new SyncAskResult(false, true, reason, session.getId(), degradedMsg);
        }
    }

    /**
     * 清除指定会话在 Spring AI ChatMemory 中的记忆
     */
    public void clearMemory(String sessionId) {
        if (sessionId != null && !sessionId.isBlank()) {
            chatMemory.clear(sessionId);
        }
    }

    /**
     * 将持久化会话里的有效问答同步到 ChatMemory（自动跳过降级提示，支持服务重启与编辑回滚）
     */
    private void syncMemoryFromSession(QaSession session) {
        chatMemory.clear(session.getId());
        List<ChatMessage> msgs = session.getMessages();
        for (int i = 0; i < msgs.size(); i++) {
            ChatMessage msg = msgs.get(i);
            if ("user".equalsIgnoreCase(msg.getRole())) {
                // 如果紧跟其后的回复是降级提示，则这一轮不写入上下文记忆
                boolean nextIsDegraded = (i + 1 < msgs.size())
                        && "model".equalsIgnoreCase(msgs.get(i + 1).getRole())
                        && msgs.get(i + 1).isDegraded();
                if (!nextIsDegraded) {
                    chatMemory.add(session.getId(), new UserMessage(msg.getContent()));
                }
            } else if ("model".equalsIgnoreCase(msg.getRole()) && !msg.isDegraded()) {
                chatMemory.add(session.getId(), new AssistantMessage(msg.getContent()));
            }
        }
    }

    private void handleStreamDegradation(SseEmitter emitter,
                                         QaSession session,
                                         String skillId,
                                         String modelName,
                                         String baseUrl,
                                         Throwable error) {
        String reason = classifyException(error);
        log.warn("流式调用异常，触发降级保护: {}", reason);
        String fallback = promptTemplates.buildDegradedFallbackMessage(reason, modelName, baseUrl);
        ChatMessage degradedMsg = ChatMessage.modelMessage(fallback, skillId, modelName, true);
        sessionService.appendMessage(session, degradedMsg);

        sendEventQuietly(emitter, "degraded", Map.of(
                "sessionId", session.getId(),
                "reason", reason,
                "modelMessage", degradedMsg
        ));
        emitter.complete();
    }

    private void sendEventQuietly(SseEmitter emitter, String eventName, Object data) {
        try {
            emitter.send(SseEmitter.event().name(eventName).data(data));
        } catch (IOException | IllegalStateException ignored) {
        }
    }

    /**
     * 将底层网络/HTTP 异常转为面向学生的清晰中文原因
     */
    public String classifyException(Throwable ex) {
        Throwable root = ex;
        StringBuilder chain = new StringBuilder();
        while (root != null) {
            if (root.getMessage() != null) {
                chain.append(" ").append(root.getMessage());
            }
            if (root instanceof ConnectException) {
                return "无法连接到目标模型服务，请检查本地 Ollama 是否启动或网络地址是否正确";
            }
            if (root instanceof SocketTimeoutException || root instanceof TimeoutException) {
                return "模型响应超时，请稍后重试或切换更轻量的模型";
            }
            root = root.getCause();
        }
        String text = chain.toString().toLowerCase();
        if (text.contains("connection refused") || text.contains("failed to resolve") || text.contains("unknownhost")) {
            return "无法连接到模型服务（连接被拒绝或域名无法解析）";
        }
        if (text.contains("timeout") || text.contains("timed out")) {
            return "请求模型服务超时，请稍后点击重试";
        }
        if (text.contains("401") || text.contains("unauthorized") || text.contains("invalid_api_key")) {
            return "API Key 认证失败（401），请检查 Key 是否正确";
        }
        if (text.contains("403") || text.contains("forbidden")) {
            return "访问被拒绝（403），请检查账号权限或模型额度";
        }
        if (text.contains("404") || text.contains("not found") || text.contains("model") && text.contains("not exist")) {
            return "接口地址或模型名称不存在（404），请核对 Base URL 与 Model Name";
        }
        if (text.contains("429") || text.contains("rate limit")) {
            return "模型接口触发限流（429），请稍后重试";
        }
        return "模型服务调用失败，请检查网络连接与模型配置";
    }

    public record TestConnectionResult(boolean connected, String message, String sampleReply, long elapsedMs) {
    }

    public record SyncAskResult(boolean success, boolean degraded, String reason,
                                String sessionId, ChatMessage modelMessage) {
    }
}
