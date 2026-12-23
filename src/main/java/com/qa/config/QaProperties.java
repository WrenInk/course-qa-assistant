package com.qa.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

/**
 * 系统业务配置属性（对应 application.yml 中的 qa.*）
 */
@Component
@ConfigurationProperties(prefix = "qa")
public class QaProperties {

    private Validation validation = new Validation();
    private Ai ai = new Ai();
    private Storage storage = new Storage();

    public Validation getValidation() {
        return validation;
    }

    public void setValidation(Validation validation) {
        this.validation = validation;
    }

    public Ai getAi() {
        return ai;
    }

    public void setAi(Ai ai) {
        this.ai = ai;
    }

    public Storage getStorage() {
        return storage;
    }

    public void setStorage(Storage storage) {
        this.storage = storage;
    }

    public static class Validation {
        private int maxQuestionLength = 1000;
        private int maxTitleLength = 50;

        public int getMaxQuestionLength() {
            return maxQuestionLength;
        }

        public void setMaxQuestionLength(int maxQuestionLength) {
            this.maxQuestionLength = maxQuestionLength;
        }

        public int getMaxTitleLength() {
            return maxTitleLength;
        }

        public void setMaxTitleLength(int maxTitleLength) {
            this.maxTitleLength = maxTitleLength;
        }
    }

    public static class Ai {
        private int connectTimeoutSeconds = 10;
        private int readTimeoutSeconds = 90;
        private int maxRetryAttempts = 2;
        private long retryBackoffMillis = 1200;
        private int maxMemoryMessages = 20;
        private double defaultTemperature = 0.3;

        public int getConnectTimeoutSeconds() {
            return connectTimeoutSeconds;
        }

        public void setConnectTimeoutSeconds(int connectTimeoutSeconds) {
            this.connectTimeoutSeconds = connectTimeoutSeconds;
        }

        public int getReadTimeoutSeconds() {
            return readTimeoutSeconds;
        }

        public void setReadTimeoutSeconds(int readTimeoutSeconds) {
            this.readTimeoutSeconds = readTimeoutSeconds;
        }

        public int getMaxRetryAttempts() {
            return maxRetryAttempts;
        }

        public void setMaxRetryAttempts(int maxRetryAttempts) {
            this.maxRetryAttempts = maxRetryAttempts;
        }

        public long getRetryBackoffMillis() {
            return retryBackoffMillis;
        }

        public void setRetryBackoffMillis(long retryBackoffMillis) {
            this.retryBackoffMillis = retryBackoffMillis;
        }

        public int getMaxMemoryMessages() {
            return maxMemoryMessages;
        }

        public void setMaxMemoryMessages(int maxMemoryMessages) {
            this.maxMemoryMessages = maxMemoryMessages;
        }

        public double getDefaultTemperature() {
            return defaultTemperature;
        }

        public void setDefaultTemperature(double defaultTemperature) {
            this.defaultTemperature = defaultTemperature;
        }
    }

    public static class Storage {
        private String sessionsDir = "./data/sessions";
        private String exportsDir = "./data/exports";

        public String getSessionsDir() {
            return sessionsDir;
        }

        public void setSessionsDir(String sessionsDir) {
            this.sessionsDir = sessionsDir;
        }

        public String getExportsDir() {
            return exportsDir;
        }

        public void setExportsDir(String exportsDir) {
            this.exportsDir = exportsDir;
        }
    }
}
