package com.qa.service;

import com.qa.model.ChatMessage;
import com.qa.model.QaSession;
import com.qa.prompt.PromptTemplates;
import com.qa.util.FileExportUtil;
import jakarta.annotation.PostConstruct;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * 会话管理服务：负责多会话的创建、查询、重命名、删除及本地 JSON 持久化
 */
@Service
public class SessionService {

    private final FileExportUtil fileExportUtil;
    private final PromptTemplates promptTemplates;
    private final Map<String, QaSession> sessionCache = new ConcurrentHashMap<>();

    public SessionService(FileExportUtil fileExportUtil, PromptTemplates promptTemplates) {
        this.fileExportUtil = fileExportUtil;
        this.promptTemplates = promptTemplates;
    }

    @PostConstruct
    public void init() {
        List<QaSession> loaded = fileExportUtil.loadAllSessions();
        for (QaSession s : loaded) {
            sessionCache.put(s.getId(), s);
        }
    }

    public List<QaSession> listSessions() {
        List<QaSession> list = new ArrayList<>(sessionCache.values());
        list.sort(Comparator.comparing(
                s -> s.getUpdatedAt() == null ? "" : s.getUpdatedAt(),
                Comparator.reverseOrder()
        ));
        return list;
    }

    public QaSession getSession(String sessionId) {
        if (sessionId == null || sessionId.isBlank()) {
            return null;
        }
        return sessionCache.get(sessionId);
    }

    public QaSession createSession(String title, String skillId) {
        String resolvedSkill = promptTemplates.resolveSkillId(skillId);
        QaSession session = QaSession.createNew(title, resolvedSkill);
        sessionCache.put(session.getId(), session);
        persistQuietly(session);
        return session;
    }

    public QaSession getOrCreateSession(String sessionId, String skillId) {
        QaSession existing = getSession(sessionId);
        if (existing != null) {
            return existing;
        }
        return createSession("新对话", skillId);
    }

    public QaSession renameSession(String sessionId, String newTitle) {
        QaSession session = sessionCache.get(sessionId);
        if (session == null) {
            return null;
        }
        session.setTitle(newTitle.trim());
        session.touch();
        persistQuietly(session);
        return session;
    }

    public boolean deleteSession(String sessionId) {
        QaSession removed = sessionCache.remove(sessionId);
        if (removed == null) {
            return false;
        }
        try {
            fileExportUtil.deleteSessionJson(sessionId);
        } catch (IOException ignored) {
        }
        return true;
    }

    /**
     * 追加一条消息并持久化；若是首条用户消息且标题仍为默认“新对话”，自动根据问题前18字生成标题
     */
    public synchronized void appendMessage(QaSession session, ChatMessage message) {
        if ("user".equalsIgnoreCase(message.getRole())
                && session.getMessages().isEmpty()
                && ("新对话".equals(session.getTitle()) || session.getTitle() == null || session.getTitle().isBlank())) {
            String preview = message.getContent().trim().replaceAll("\\s+", " ");
            session.setTitle(preview.length() > 18 ? preview.substring(0, 18) + "..." : preview);
        }
        session.getMessages().add(message);
        if (message.getSkillId() != null && !message.getSkillId().isBlank()) {
            session.setSkillId(message.getSkillId());
        }
        session.touch();
        persistQuietly(session);
    }

    /**
     * 回滚最后一轮对话（移除尾部连续的 model 回复及对应最后一条 user 提问），用于“编辑上一轮”或“重试”
     */
    public synchronized void rollbackLastTurn(QaSession session) {
        List<ChatMessage> msgs = session.getMessages();
        if (msgs.isEmpty()) {
            return;
        }
        // 先移除尾部可能存在的 model 回复
        while (!msgs.isEmpty() && !"user".equalsIgnoreCase(msgs.get(msgs.size() - 1).getRole())) {
            msgs.remove(msgs.size() - 1);
        }
        // 再移除对应的最后一条 user 消息
        if (!msgs.isEmpty() && "user".equalsIgnoreCase(msgs.get(msgs.size() - 1).getRole())) {
            msgs.remove(msgs.size() - 1);
        }
        session.touch();
        persistQuietly(session);
    }

    public void persistQuietly(QaSession session) {
        try {
            fileExportUtil.saveSessionJson(session);
        } catch (IOException ignored) {
        }
    }
}
