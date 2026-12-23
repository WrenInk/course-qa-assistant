# 智能课程知识点答疑助手（Course QA Assistant）

> Java 课程设计项目：基于 **Spring Boot 3.4 + Spring AI 1.0 + React 19 流式 Web 前端 + 内置网页终端面板** 构建的课程知识点答疑系统，同时兼容本地 **Ollama** 与云端 OpenAI 协议大模型（DeepSeek、通义千问、OpenAI 等）。

## 在线演示网站

- **演示地址**：[https://wrenink.github.io/course-qa-assistant/](https://wrenink.github.io/course-qa-assistant/)
- **演示说明**：演示站已通过 GitHub Pages 自动打包发布，**无需启动后端与模型服务**即可直接在浏览器中体验完整交互界面、流式打字机渲染、Markdown 表格、代码语法高亮、KaTeX 数学公式、TXT 导出与内置网页控制台。
- **内置打包的 3 组演示流程**（左侧会话列表已预置，点击首页 3 张快捷卡片也可触发流式回放）：
  1. **Java 核心**：讲解 Java 中抽象类与接口的区别、使用场景、完整代码示例与易错点辨析
  2. **数据结构**：解释快速排序的核心思想、三数取中 Java 实现、平均/最坏时间复杂度与优化思路
  3. **人工智能**：解析梯度下降算法、学习率过大/过小的影响及结合动量法（Momentum）的改进与 Python 示例

## 核心特性

- **动态模型接入与历史回填**：设置弹窗提供 **本地 Ollama / DeepSeek / 通义千问 / OpenAI** 一键预设卡片，支持配置 `Base URL`、`API Key`、`Model Name` 与 `Temperature`（0.0–1.5），自动保存在 `localStorage` 并在下次打开时回填；支持“测试连接”与 Toast 即时反馈。
- **内置可切换 Skill 提示词模板**：
  - `standard_qa`（默认）：强制按照【知识点定义 + 代码/实例 + 易错点辨析】三段式结构化输出
  - `problem_solving`：解题思路助手
  - `concept_deep_dive`：深度知识点讲解
  - `quiz_practice`：出题自测教练
- **流式对话界面**：支持亮色 / 暗色 / 跟随系统主题切换；集成 `@assistant-ui/react`、Markdown（GFM）、KaTeX 数学公式、代码语法高亮与一键复制，支持会话搜索、按日期分组、重命名与删除。
- **上下文记忆与编辑重发**：基于 Spring AI `MessageWindowChatMemory` 管理多轮对话；支持**编辑上一轮提问并重新生成**（自动回滚该轮记忆）及**超时/失败一键重试**。
- **超时重试与友好降级**：配置 HTTP 连接/读取超时与自动重试，连接异常时通过页面内 Alert 横幅与 Toast 提示并在对话区展示友好降级卡片。
- **本地 JSON 持久化与 TXT 导出**：会话按 `user` / `model` 角色结构保存为本地 JSON（`./data/sessions`），支持导出为 `.txt` 或直接通过浏览器下载。
- **内置 Web 控制台面板**：点击终端入口可弹出深色仿终端窗口（支持 `↑/↓` 历史指令），支持 `help`、`skills`、`skill <id>`、`sessions`、`new`、`test`、`export`、`clear` 等命令行交互并与主页面会话实时同步。

## 技术栈

| 模块 | 技术选型 |
|---|---|
| 后端框架 | Java 21、Spring Boot 3.4.5、Spring AI 1.0.0（OpenAI 兼容协议）、WebFlux SSE、Spring Retry |
| 前端框架 | React 19、TypeScript、Vite、Tailwind CSS v4、shadcn/ui（Radix UI）、`@assistant-ui/react`、Zustand |
| 渲染增强 | `remark-gfm`、`remark-math`、`rehype-katex`、`rehype-highlight`、`highlight.js`、`katex` |
| 演示部署 | GitHub Actions + GitHub Pages（静态离线演示模式） |

## 快速启动（完整版）

1. 确保本机已安装 **JDK 21** 与 **Maven 3.9+**（或直接在 IntelliJ IDEA 中打开 `pom.xml`）。
2. 启动项目：
   ```bash
   mvn spring-boot:run
   ```
3. 浏览器访问：`http://localhost:8080`
4. 点击右上角模型状态胶囊打开配置弹窗，选择本地 Ollama（`http://localhost:11434`，API Key 留空，模型如 `qwen2.5:3b`）或云端模型配置，点击“测试连接”后即可开始提问。

## 前端开发与演示站构建

- **Maven 一体化打包**：`pom.xml` 集成了 `frontend-maven-plugin`，运行 `mvn package` 会自动构建 `frontend/` 并输出产物到 `src/main/resources/static/`。
- **跳过前端构建**：仅调试后端 Java 代码时可执行 `mvn package -DskipFrontend=true`。
- **前端热更新开发**：先启动后端（8080 端口），再运行：
  ```bash
  cd frontend
  npm install
  npm run dev
  ```
  访问 `http://localhost:5173`（`/api` 自动代理至 `http://localhost:8080`）。
- **本地打包静态演示站**：
  ```bash
  cd frontend
  VITE_DEMO_MODE=true VITE_BASE_PATH=/course-qa-assistant/ VITE_OUT_DIR=dist-demo npm run build:demo
  ```
  产物位于 `frontend/dist-demo/`，可通过 `npx vite preview --outDir dist-demo` 本地预览。
