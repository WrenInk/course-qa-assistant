package com.qa;

import com.qa.config.QaProperties;
import com.qa.model.ChatMessage;
import com.qa.model.ModelConfigDto;
import com.qa.model.QaSession;
import com.qa.prompt.PromptTemplates;
import com.qa.service.AiClientFactory;
import com.qa.util.FileExportUtil;
import com.qa.util.InputValidator;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.nio.file.Files;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.*;

class QaCoreUnitTest {

    @Test
    void testPromptTemplatesDefaultThreePartConstraint() {
        PromptTemplates templates = new PromptTemplates();
        String prompt = templates.getSystemPrompt(PromptTemplates.DEFAULT_SKILL_ID);
        assertTrue(prompt.contains("【知识点定义】"));
        assertTrue(prompt.contains("【代码/实例】"));
        assertTrue(prompt.contains("【易错点辨析】"));
        assertEquals(4, templates.listSkills().size());
        assertEquals(PromptTemplates.DEFAULT_SKILL_ID, templates.resolveSkillId("non_existent"));
    }

    @Test
    void testInputValidator() {
        QaProperties props = new QaProperties();
        props.getValidation().setMaxQuestionLength(20);
        InputValidator validator = new InputValidator(props);

        assertNotNull(validator.validateQuestion(""));
        assertNotNull(validator.validateQuestion("   "));
        assertNotNull(validator.validateQuestion("这是一个超过二十个字限制的非常非常非常长的问题测试"));
        assertNull(validator.validateQuestion("什么是Java多态？"));

        assertNotNull(validator.validateModelConfig(new ModelConfigDto("ftp://bad", "", "qwen2.5:3b")));
        assertNotNull(validator.validateModelConfig(new ModelConfigDto("http://localhost:11434", "", "")));
        assertNull(validator.validateModelConfig(new ModelConfigDto("http://localhost:11434", "", "qwen2.5:3b")));
    }

    @Test
    void testNormalizeEndpoint() {
        AiClientFactory factory = new AiClientFactory(new QaProperties());

        AiClientFactory.EndpointSpec ollama = factory.normalizeEndpoint("http://localhost:11434/");
        assertEquals("http://localhost:11434", ollama.baseUrl());
        assertEquals("/v1/chat/completions", ollama.completionsPath());

        AiClientFactory.EndpointSpec deepseek = factory.normalizeEndpoint("https://api.deepseek.com/v1/");
        assertEquals("https://api.deepseek.com/v1", deepseek.baseUrl());
        assertEquals("/chat/completions", deepseek.completionsPath());

        AiClientFactory.EndpointSpec full = factory.normalizeEndpoint("https://api.openai.com/v1/chat/completions");
        assertEquals("https://api.openai.com/v1", full.baseUrl());
        assertEquals("/chat/completions", full.completionsPath());
    }

    @Test
    void testSessionJsonAndTxtExport(@TempDir Path tempDir) throws Exception {
        QaProperties props = new QaProperties();
        props.getStorage().setSessionsDir(tempDir.resolve("sessions").toString());
        props.getStorage().setExportsDir(tempDir.resolve("exports").toString());

        PromptTemplates templates = new PromptTemplates();
        FileExportUtil exportUtil = new FileExportUtil(props, templates);

        QaSession session = QaSession.createNew("Java多态复习", PromptTemplates.DEFAULT_SKILL_ID);
        session.getMessages().add(ChatMessage.userMessage("什么是多态？", PromptTemplates.DEFAULT_SKILL_ID));
        session.getMessages().add(ChatMessage.modelMessage("## 【知识点定义】\n多态指同一接口不同实现。",
                PromptTemplates.DEFAULT_SKILL_ID, "qwen2.5:3b", false));

        exportUtil.saveSessionJson(session);
        assertEquals(1, exportUtil.loadAllSessions().size());

        FileExportUtil.ExportResult result = exportUtil.exportSessionToTxt(session);
        assertTrue(Files.exists(Path.of(result.absolutePath())));
        String txt = Files.readString(Path.of(result.absolutePath()));
        assertTrue(txt.contains("[role: user]"));
        assertTrue(txt.contains("[role: model]"));
        assertTrue(txt.contains("什么是多态？"));
        assertTrue(txt.contains("【知识点定义】"));
    }
}
