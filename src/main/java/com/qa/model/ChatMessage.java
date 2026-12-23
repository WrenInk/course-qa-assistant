package com.qa.model;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.UUID;

/**
 * 单条对话消息实体（后端 JSON 持久化及导出 TXT 的基础结构，区分 user / model 角色）
 */
public class ChatMessage {

    private static final DateTimeFormatter FORMATTER = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

    private String id;
    /** 角色类型：user / model */
    private String role;
    private String content;
    private String timestamp;
    private String skillId;
    private String modelName;
    private boolean degraded;

    public ChatMessage() {
    }

    public static ChatMessage userMessage(String content, String skillId) {
        ChatMessage msg = new ChatMessage();
        msg.setId(UUID.randomUUID().toString());
        msg.setRole("user");
        msg.setContent(content);
        msg.setTimestamp(LocalDateTime.now().format(FORMATTER));
        msg.setSkillId(skillId);
        msg.setDegraded(false);
        return msg;
    }

    public static ChatMessage modelMessage(String content, String skillId, String modelName, boolean degraded) {
        ChatMessage msg = new ChatMessage();
        msg.setId(UUID.randomUUID().toString());
        msg.setRole("model");
        msg.setContent(content);
        msg.setTimestamp(LocalDateTime.now().format(FORMATTER));
        msg.setSkillId(skillId);
        msg.setModelName(modelName);
        msg.setDegraded(degraded);
        return msg;
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getRole() {
        return role;
    }

    public void setRole(String role) {
        this.role = role;
    }

    public String getContent() {
        return content;
    }

    public void setContent(String content) {
        this.content = content;
    }

    public String getTimestamp() {
        return timestamp;
    }

    public void setTimestamp(String timestamp) {
        this.timestamp = timestamp;
    }

    public String getSkillId() {
        return skillId;
    }

    public void setSkillId(String skillId) {
        this.skillId = skillId;
    }

    public String getModelName() {
        return modelName;
    }

    public void setModelName(String modelName) {
        this.modelName = modelName;
    }

    public boolean isDegraded() {
        return degraded;
    }

    public void setDegraded(boolean degraded) {
        this.degraded = degraded;
    }
}
