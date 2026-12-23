package com.qa.model;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/**
 * 对话会话实体（以 JSON 文件持久化至本地）
 */
public class QaSession {

    private static final DateTimeFormatter FORMATTER = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

    private String id;
    private String title;
    private String skillId;
    private String createdAt;
    private String updatedAt;
    private List<ChatMessage> messages = new ArrayList<>();

    public QaSession() {
    }

    public static QaSession createNew(String title, String skillId) {
        String now = LocalDateTime.now().format(FORMATTER);
        QaSession session = new QaSession();
        session.setId(UUID.randomUUID().toString());
        session.setTitle(title != null && !title.isBlank() ? title.trim() : "新对话");
        session.setSkillId(skillId);
        session.setCreatedAt(now);
        session.setUpdatedAt(now);
        return session;
    }

    public void touch() {
        this.updatedAt = LocalDateTime.now().format(FORMATTER);
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getSkillId() {
        return skillId;
    }

    public void setSkillId(String skillId) {
        this.skillId = skillId;
    }

    public String getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(String createdAt) {
        this.createdAt = createdAt;
    }

    public String getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(String updatedAt) {
        this.updatedAt = updatedAt;
    }

    public List<ChatMessage> getMessages() {
        return messages;
    }

    public void setMessages(List<ChatMessage> messages) {
        this.messages = messages != null ? messages : new ArrayList<>();
    }
}
