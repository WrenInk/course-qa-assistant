package com.qa.model;

/**
 * 前端提问 / 编辑重发 / 重试请求体
 */
public class ChatRequest {

    private String sessionId;
    private String question;
    private String skillId;
    private ModelConfigDto modelConfig;
    /** true 表示编辑或重试上一轮提问：先回滚上一轮问答与 ChatMemory，再重新生成 */
    private boolean replaceLastTurn;

    public String getSessionId() {
        return sessionId;
    }

    public void setSessionId(String sessionId) {
        this.sessionId = sessionId;
    }

    public String getQuestion() {
        return question;
    }

    public void setQuestion(String question) {
        this.question = question;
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

    public boolean isReplaceLastTurn() {
        return replaceLastTurn;
    }

    public void setReplaceLastTurn(boolean replaceLastTurn) {
        this.replaceLastTurn = replaceLastTurn;
    }
}
