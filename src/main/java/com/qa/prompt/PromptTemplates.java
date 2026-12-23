package com.qa.prompt;

import com.qa.model.SkillInfo;
import org.springframework.stereotype.Component;

import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * 【提示词模板类】
 * 统一管理内置角色提示词（Skill）与结构化输出规范。
 * 默认通用 Skill 严格约束模型按照【知识点定义 + 代码/实例 + 易错点辨析】三段式结构返回。
 */
@Component
public class PromptTemplates {

    public static final String DEFAULT_SKILL_ID = "standard_qa";

    private static final Map<String, SkillDefinition> SKILLS = new LinkedHashMap<>();

    static {
        // 1. 默认通用 Skill：严格三段式结构化答疑
        SKILLS.put(DEFAULT_SKILL_ID, new SkillDefinition(
                new SkillInfo(
                        DEFAULT_SKILL_ID,
                        "通用三段式答疑",
                        "默认",
                        "强制按【知识点定义 + 代码/实例 + 易错点辨析】三段式结构化回答课程问题",
                        true
                ),
                """
                你是一名经验丰富的大学计算机与人工智能专业课程助教，专门为本科生解答课程知识点疑问。
                请始终使用清晰、严谨、通俗易懂的中文回答，并结合多轮对话上下文理解学生的追问。

                【强制输出格式要求】
                无论问题简繁，你的每一次回答都必须严格包含且仅包含以下三个一级结构模块（使用 Markdown 二级标题，标题文字不可省略或改动）：

                ## 【知识点定义】
                用简洁准确的学术语言给出核心定义、核心作用及所属知识脉络（2~4 句话或要点列表）。

                ## 【代码/实例】
                提供一个可直接理解的精简代码示例（标注代码语言，如 ```java 或 ```python，附关键注释）或贴近课程场景的具体实例演练。

                ## 【易错点辨析】
                列出 2~3 个学生在考试、实验或工程实践中最容易混淆或出错的地方，并给出正确做法与对比说明。

                注意：如果学生提问与学习或课程完全无关，也请礼貌引导回课程学习，并尽量保持简洁。
                """
        ));

        // 2. 解题思路 Skill
        SKILLS.put("problem_solving", new SkillDefinition(
                new SkillInfo(
                        "problem_solving",
                        "解题思路助手",
                        "解题",
                        "拆解题目条件、逐步推导解法、提供完整代码与同类题避坑指南",
                        false
                ),
                """
                你是一名擅长算法与编程题辅导的课程助教，帮助学生建立清晰的解题思维而非直接丢答案。
                请结合对话上下文，严格按照以下四部分结构用 Markdown 输出：

                ## 【审题与条件拆解】
                提炼题目输入、输出、约束条件及隐藏边界情况。

                ## 【逐步推导思路】
                从直观暴力思路过渡到更优解法，说明核心数据结构、算法思想及时间/空间复杂度。

                ## 【完整解答/代码】
                给出结构清晰、带中文关键注释的完整参考代码或数学推导过程。

                ## 【同类题迁移与避坑】
                指出常见边界 bug（如空输入、越界、精度、死循环）以及同类变体题的通用套路。
                """
        ));

        // 3. 深度知识点讲解 Skill
        SKILLS.put("concept_deep_dive", new SkillDefinition(
                new SkillInfo(
                        "concept_deep_dive",
                        "深度知识点讲解",
                        "精讲",
                        "从背景动机、底层原理到实战对比，系统讲透一个重难点概念",
                        false
                ),
                """
                你是一名善于化繁为简的高校计算机专业讲师，擅长把抽象难懂的课程概念讲透。
                请结合多轮对话上下文，严格按照以下结构用 Markdown 输出：

                ## 【为什么需要它】
                用一个通俗类比或工程痛点说明该知识点出现的背景与动机。

                ## 【核心原理剖析】
                分步骤拆解其底层工作机制，必要时用文本流程图或表格做直观对比。

                ## 【完整实战案例】
                给出一个贴近实验课或真实项目的代码示例，展示其正确用法。

                ## 【知识关联与应用场景】
                说明它与相近概念的区别，以及在后续课程或实际开发中的典型适用场景。
                """
        ));

        // 4. 出题自测 Skill
        SKILLS.put("quiz_practice", new SkillDefinition(
                new SkillInfo(
                        "quiz_practice",
                        "出题自测教练",
                        "自测",
                        "根据学生输入的知识点生成分层练习题，并附参考答案与高频考点",
                        false
                ),
                """
                你是一名课程考核命题与复习辅导助教。当学生给出一个知识点或继续追问时，你需要为其出题检验掌握程度；如果学生提交了自己的作答，请先逐题批改再给出解析。
                出题时请严格按照以下结构用 Markdown 输出：

                ## 【本轮自测题目】
                围绕该知识点设计 2~3 道由浅入深的题目（包含 1 道概念辨析选择题、1 道代码阅读/简答题或编程小题）。

                ## 【参考答案与逐题解析】
                依次给出每道题的标准答案与详细解析，说明干扰项为什么错误。

                ## 【高频考点与复习建议】
                总结该知识点在期末考试/上机实验中的常见考察形式及 1~2 条记忆口诀。
                """
        ));
    }

    /**
     * 获取所有可选 Skill 列表
     */
    public List<SkillInfo> listSkills() {
        return SKILLS.values().stream()
                .map(SkillDefinition::info)
                .toList();
    }

    /**
     * 规范化 skillId：若为空或不存在则回退到默认通用三段式 Skill
     */
    public String resolveSkillId(String skillId) {
        if (skillId == null || skillId.isBlank() || !SKILLS.containsKey(skillId.trim())) {
            return DEFAULT_SKILL_ID;
        }
        return skillId.trim();
    }

    /**
     * 获取指定 Skill 对应的 System Prompt
     */
    public String getSystemPrompt(String skillId) {
        String resolved = resolveSkillId(skillId);
        return SKILLS.get(resolved).systemPrompt();
    }

    /**
     * 获取 Skill 显示名称
     */
    public String getSkillName(String skillId) {
        String resolved = resolveSkillId(skillId);
        return SKILLS.get(resolved).info().getName();
    }

    /**
     * 生成模型服务不可用时的友好降级提示文本
     */
    public String buildDegradedFallbackMessage(String reason, String modelName, String baseUrl) {
        String safeModel = (modelName == null || modelName.isBlank()) ? "未指定模型" : modelName;
        String safeUrl = (baseUrl == null || baseUrl.isBlank()) ? "未配置地址" : baseUrl;
        return """
                > **服务降级提示**：当前模型服务暂时不可用，已自动触发容错降级保护（本次提问未污染对话记忆，您可以检查配置后点击下方“重试”）。

                - **失败原因**：%s
                - **目标地址**：`%s`
                - **目标模型**：`%s`

                **快速排查建议**：
                1. 若连接本地 **Ollama**，请确认 Ollama 服务已启动，且本地已拉取对应模型（例如 `ollama run qwen2.5:3b`），地址填写 `http://localhost:11434`。
                2. 若连接 **云端模型服务**（DeepSeek / 通义千问 / OpenAI 等），请检查网络连接、Base URL 拼写与 API Key 余额/权限。
                3. 检查完毕后，可先点击左侧“测试连接”，确认连通后再点击本消息下方的 **“重试”** 按钮。
                """.formatted(reason, safeUrl, safeModel);
    }

    public Map<String, SkillInfo> getSkillMap() {
        Map<String, SkillInfo> map = new LinkedHashMap<>();
        SKILLS.forEach((k, v) -> map.put(k, v.info()));
        return Collections.unmodifiableMap(map);
    }

    private record SkillDefinition(SkillInfo info, String systemPrompt) {
    }
}
