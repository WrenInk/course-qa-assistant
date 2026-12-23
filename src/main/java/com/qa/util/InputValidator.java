package com.qa.util;

import com.qa.config.QaProperties;
import com.qa.model.ModelConfigDto;
import org.springframework.stereotype.Component;

import java.net.URI;

/**
 * 输入合法性校验工具类
 * 负责过滤空输入、纯空白文本、超长输入及模型配置参数校验
 */
@Component
public class InputValidator {

    private final QaProperties properties;

    public InputValidator(QaProperties properties) {
        this.properties = properties;
    }

    /**
     * 校验用户提问内容，返回错误说明；合法时返回 null
     */
    public String validateQuestion(String question) {
        if (question == null || question.isBlank()) {
            return "提问内容不能为空，请输入课程相关问题后再发送。";
        }
        String trimmed = question.trim();
        int maxLen = properties.getValidation().getMaxQuestionLength();
        if (trimmed.length() > maxLen) {
            return "输入内容过长（当前 " + trimmed.length() + " 字，上限 " + maxLen + " 字），请精简或分段提问。";
        }
        return null;
    }

    /**
     * 校验会话重命名标题
     */
    public String validateSessionTitle(String title) {
        if (title == null || title.isBlank()) {
            return "会话名称不能为空。";
        }
        int maxLen = properties.getValidation().getMaxTitleLength();
        if (title.trim().length() > maxLen) {
            return "会话名称不能超过 " + maxLen + " 个字符。";
        }
        return null;
    }

    /**
     * 校验动态模型连接配置（URL 合法性 + 模型名非空）
     */
    public String validateModelConfig(ModelConfigDto config) {
        if (config == null) {
            return "请先在左侧配置模型连接信息（Base URL 和 Model Name）。";
        }
        if (config.getBaseUrl() == null || config.getBaseUrl().isBlank()) {
            return "Base URL 不能为空，例如本地 Ollama 填写 http://localhost:11434";
        }
        String url = config.getBaseUrl().trim();
        try {
            URI uri = URI.create(url);
            String scheme = uri.getScheme();
            if (scheme == null || (!scheme.equalsIgnoreCase("http") && !scheme.equalsIgnoreCase("https"))
                    || uri.getHost() == null || uri.getHost().isBlank()) {
                return "Base URL 格式不正确，请以 http:// 或 https:// 开头并包含有效主机名。";
            }
        } catch (IllegalArgumentException ex) {
            return "Base URL 格式非法，请检查是否包含空格或特殊字符。";
        }

        if (config.getModelName() == null || config.getModelName().isBlank()) {
            return "Model Name 不能为空，例如 qwen2.5:3b 或 deepseek-chat。";
        }
        return null;
    }
}
