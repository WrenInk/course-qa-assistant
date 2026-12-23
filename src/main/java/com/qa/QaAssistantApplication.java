package com.qa;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.core.env.Environment;

/**
 * 智能课程知识点答疑助手主启动类
 */
@SpringBootApplication
public class QaAssistantApplication {

    public static void main(String[] args) {
        SpringApplication.run(QaAssistantApplication.class, args);
    }

    @EventListener(ApplicationReadyEvent.class)
    public void onReady(ApplicationReadyEvent event) {
        Environment env = event.getApplicationContext().getEnvironment();
        String port = env.getProperty("local.server.port", env.getProperty("server.port", "8080"));
        String contextPath = env.getProperty("server.servlet.context-path", "");
        String url = "http://localhost:" + port + contextPath;

        System.out.println();
        System.out.println("============================================================");
        System.out.println("  智能课程知识点答疑助手 (Course QA) 已启动成功!");
        System.out.println("  前端访问地址: " + url);
        System.out.println("  按 Ctrl + C 停止服务");
        System.out.println("============================================================");
        System.out.println();
    }
}
