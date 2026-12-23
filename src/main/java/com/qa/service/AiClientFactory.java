package com.qa.service;

import com.qa.config.QaProperties;
import com.qa.model.ModelConfigDto;
import io.netty.channel.ChannelOption;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.openai.OpenAiChatModel;
import org.springframework.ai.openai.OpenAiChatOptions;
import org.springframework.ai.openai.api.OpenAiApi;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.http.client.reactive.ReactorClientHttpConnector;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.netty.http.client.HttpClient;

import java.time.Duration;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Pattern;

/**
 * 动态模型客户端工厂
 * 根据前端传入的 (baseUrl, apiKey, modelName) 动态构建带超时控制的 Spring AI ChatClient，
 * 同时兼容本地 Ollama (/v1) 与各类 OpenAI 协议云端大模型服务。
 */
@Component
public class AiClientFactory {

    private static final Pattern VERSION_SUFFIX = Pattern.compile(".*/v\\d+$");

    private final QaProperties properties;
    private final Map<String, ChatClient> clientCache = new ConcurrentHashMap<>();

    public AiClientFactory(QaProperties properties) {
        this.properties = properties;
    }

    /**
     * 获取或创建对应配置的 ChatClient（带轻量缓存）
     */
    public ChatClient getChatClient(ModelConfigDto config) {
        EndpointSpec spec = normalizeEndpoint(config.getBaseUrl());
        String effectiveKey = (config.getApiKey() == null || config.getApiKey().isBlank())
                ? "no-key-required"
                : config.getApiKey().trim();
        String modelName = config.getModelName().trim();
        double temperature = config.getTemperature() != null
                ? config.getTemperature()
                : properties.getAi().getDefaultTemperature();

        String cacheKey = spec.baseUrl() + "|" + spec.completionsPath() + "|"
                + effectiveKey.hashCode() + "|" + modelName + "|" + temperature;

        return clientCache.computeIfAbsent(cacheKey, k -> buildChatClient(spec, effectiveKey, modelName, temperature));
    }

    private ChatClient buildChatClient(EndpointSpec spec, String apiKey, String modelName, double temperature) {
        int connectTimeoutSec = properties.getAi().getConnectTimeoutSeconds();
        int readTimeoutSec = properties.getAi().getReadTimeoutSeconds();

        // 1. 同步 RestClient 超时配置（用于连接测试、同步调用）
        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(Duration.ofSeconds(connectTimeoutSec));
        requestFactory.setReadTimeout(Duration.ofSeconds(readTimeoutSec));
        RestClient.Builder restClientBuilder = RestClient.builder().requestFactory(requestFactory);

        // 2. 响应式 WebClient 超时配置（用于 SSE 流式调用）
        HttpClient reactorHttpClient = HttpClient.create()
                .option(ChannelOption.CONNECT_TIMEOUT_MILLIS, connectTimeoutSec * 1000)
                .responseTimeout(Duration.ofSeconds(readTimeoutSec));
        WebClient.Builder webClientBuilder = WebClient.builder()
                .clientConnector(new ReactorClientHttpConnector(reactorHttpClient));

        // 3. 构建 Spring AI OpenAiApi & OpenAiChatModel
        OpenAiApi openAiApi = OpenAiApi.builder()
                .baseUrl(spec.baseUrl())
                .completionsPath(spec.completionsPath())
                .apiKey(apiKey)
                .restClientBuilder(restClientBuilder)
                .webClientBuilder(webClientBuilder)
                .build();

        OpenAiChatOptions options = OpenAiChatOptions.builder()
                .model(modelName)
                .temperature(temperature)
                .build();

        OpenAiChatModel chatModel = OpenAiChatModel.builder()
                .openAiApi(openAiApi)
                .defaultOptions(options)
                .build();

        return ChatClient.builder(chatModel).build();
    }

    /**
     * 规范化用户输入的 Base URL，智能适配以下常见写法：
     * - http://localhost:11434           -> baseUrl=http://localhost:11434, path=/v1/chat/completions
     * - http://localhost:11434/v1        -> baseUrl=http://localhost:11434/v1, path=/chat/completions
     * - https://api.deepseek.com/v1      -> baseUrl=https://api.deepseek.com/v1, path=/chat/completions
     * - https://.../compatible-mode/v1   -> baseUrl=https://.../compatible-mode/v1, path=/chat/completions
     * - https://.../v1/chat/completions  -> baseUrl=https://.../v1, path=/chat/completions
     */
    public EndpointSpec normalizeEndpoint(String rawUrl) {
        String url = rawUrl.trim();
        while (url.endsWith("/")) {
            url = url.substring(0, url.length() - 1);
        }
        if (url.endsWith("/chat/completions")) {
            String base = url.substring(0, url.length() - "/chat/completions".length());
            return new EndpointSpec(base, "/chat/completions");
        }
        if (VERSION_SUFFIX.matcher(url).matches()) {
            return new EndpointSpec(url, "/chat/completions");
        }
        return new EndpointSpec(url, "/v1/chat/completions");
    }

    public record EndpointSpec(String baseUrl, String completionsPath) {
    }
}
