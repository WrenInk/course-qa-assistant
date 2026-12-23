import { formatNow } from "./utils";
import type {
  ApiResult,
  ChatMessage,
  ConsoleResponse,
  ExportResult,
  MetaData,
  ModelConfig,
  QaSession,
  SkillInfo,
  TestConnectionData,
} from "./types";
import type { StreamCallbacks } from "./api";

export const IS_DEMO_MODE = import.meta.env.VITE_DEMO_MODE === "true";

export const DEMO_SKILLS: SkillInfo[] = [
  {
    id: "standard_qa",
    name: "通用三段式答疑",
    badge: "默认",
    description: "强制按【知识点定义 + 代码/实例 + 易错点辨析】三段式结构化回答课程问题",
    defaultSkill: true,
  },
  {
    id: "problem_solving",
    name: "解题思路助手",
    badge: "解题",
    description: "拆解题目条件、逐步推导解法、提供完整代码与同类题避坑指南",
    defaultSkill: false,
  },
  {
    id: "concept_deep_dive",
    name: "深度知识点讲解",
    badge: "精讲",
    description: "从背景动机、底层原理到实战对比，系统讲透一个重难点概念",
    defaultSkill: false,
  },
  {
    id: "quiz_practice",
    name: "出题自测教练",
    badge: "自测",
    description: "根据学生输入的知识点生成分层练习题，并附参考答案与高频考点",
    defaultSkill: false,
  },
];

interface DemoFlowPreset {
  id: string;
  keywords: string[];
  session: QaSession;
}

const DEMO_FLOW_PRESETS: DemoFlowPreset[] = [
  {
    id: "c822263f-2dd7-40be-b465-7ad4d294c867",
    keywords: ["抽象类", "接口", "abstract", "interface"],
    session: {
      id: "c822263f-2dd7-40be-b465-7ad4d294c867",
      title: "请讲解 Java 中抽象类与接口的区...",
      skillId: "standard_qa",
      createdAt: "2026-12-17 03:28:59",
      updatedAt: "2026-12-17 03:29:19",
      messages: [
        {
          id: "a0537174-e7d2-41cb-958f-fc00a8fbfdcd",
          role: "user",
          content: "请讲解 Java 中抽象类与接口的区别及各自使用场景，并给出代码示例与易错点辨析。",
          timestamp: "2026-12-17 03:29:06",
          skillId: "standard_qa",
          degraded: false,
        },
        {
          id: "9edf6f76-42cd-4fea-b055-88c67a02d991",
          role: "model",
          content:
            "## 【知识点定义】\n\n- **抽象类（abstract class）**：用 `abstract` 修饰的类，可同时包含抽象方法（无方法体）与普通方法、实例字段、构造器、静态成员；只能被**单继承**（`extends`），一般用于表达 `is-a` 关系，并复用**状态 + 算法骨架**（模板方法模式）。\n- **接口（interface）**：一组能力/契约的声明，用于表达 `can-do` 关系；一个类可**多实现**（`implements`）。Java 8 起可有 `default` 方法与 `static` 方法，Java 9 起可有 `private` 方法，但**不能有实例字段与构造器**。\n- **核心差异脉络**：抽象类侧重\"**是什么 + 代码复用**\"（单继承、有状态）；接口侧重\"**能做什么 + 解耦规范**\"（多实现、无状态）。工程上常**二者结合**：接口定义契约，抽象类提供默认实现/公共骨架（如 `List` 与 `AbstractList`）。\n\n| 对比项 | 抽象类 | 接口 |\n|---|---|---|\n| 继承/实现 | 单继承 `extends` | 多实现 `implements` |\n| 成员变量 | 任意（可实例字段） | 隐式 `public static final` 常量 |\n| 构造器 | 有（供子类 `super()`） | 无 |\n| 方法 | 抽象/普通/静态/私有均可 | 抽象、`default`、`static`、`private` |\n| 访问修饰符 | 任意 | 方法/成员隐式 `public` |\n| 设计语义 | is-a、模板复用 | can-do、规范解耦 |\n\n## 【代码/实例】\n\n```java\n// 1) 接口：定义“能支付”的契约（含默认方法与静态工厂）\ninterface Payable {\n    double RATE = 0.06;                 // 隐式 public static final 常量\n\n    double pay(double amount);          // 隐式 public abstract，唯一抽象方法 → 函数式接口\n\n    default void log(String msg) {      // 默认方法：提供可复用实现，实现类可不重写\n        System.out.println(\"[LOG] \" + msg);\n    }\n\n    static Payable ofTax() {            // 静态方法：属于接口本身，不能被实现类继承\n        return amount -> amount * (1 + RATE);  // 可用 Lambda 实现（因为只有一个抽象方法）\n    }\n}\n\n// 2) 抽象类：抽取“员工”的公共状态与算法骨架（模板方法）\nabstract class Employee implements Payable {\n    protected final String name;        // 抽象类可以有实例字段\n\n    protected Employee(String name) {   // 抽象类有构造器，子类通过 super 调用\n        this.name = name;\n    }\n\n    public abstract double salary();    // 子类必须实现的差异化部分\n\n    @Override\n    public double pay(double amount) {  // 统一实现接口方法：算法骨架固定\n        log(name + \" 实发 \" + amount);  // 复用接口的 default 方法\n        return salary() + amount;\n    }\n}\n\n// 3) 具体类：只需补齐 salary()，其余全部继承\nclass Engineer extends Employee {\n    Engineer(String name) { super(name); }\n    @Override\n    public double salary() { return 20000; }\n}\n\npublic class Demo {\n    public static void main(String[] args) {\n        Employee e = new Engineer(\"张三\");     // 抽象类不能 new，但可作变量类型（多态）\n        System.out.println(e.pay(5000));       // 输出：20000 + 5000 = 25000.0\n\n        Payable tax = Payable.ofTax();         // 静态工厂 + Lambda\n        System.out.println(tax.pay(1000));     // 输出：1060.0\n    }\n}\n```\n\n**场景速查**\n- 用**抽象类**：若干子类共享字段/构造逻辑、需要防止被随意 `new`、需要固定算法流程（如 `AbstractShape` 缓存 `area`、`AbstractList` 提供公共骨架）。\n- 用**接口**：只关心能力、希望解耦与多继承（如 `Comparable`、`Runnable`、策略模式中的 `Strategy`）；需要 Lambda 支持时必须是**函数式接口**。\n- **结合使用**：`interface` 定规范 + `abstract class` 给默认实现（JDK 的集合框架即此模式）。\n\n## 【易错点辨析】\n\n1. **\"接口里不能有方法体 / 不能有字段\"（过时认知）**\n   - 错误：以为接口方法只能是 `public abstract`。\n   - 正确：Java 8 起可写 `default`、`static` 方法，Java 9 起可有 `private` 辅助方法；但字段仍是**隐式 `public static final`**，必须初始化，且接口**没有构造器**。考试中切记：接口字段不能是普通实例变量。\n\n2. **`default` 方法冲突与覆盖权限**\n   - 场景：类同时实现 `A`、`B`，二者都有同名同参 `default void f()`，编译报\"inherited unrelated defaults\"。\n   - 正确做法：在子类中显式重写，并用 `A.super.f()` / `B.super.f()` 指定调用哪个父接口实现。\n   - 另一坑：接口方法隐式 `public`，实现类重写时**不能降低可见性**（写成包私有或 `protected` 直接编译失败）。\n   - 还需注意：`default` 方法不能被用来重写 `Object` 的 `equals/hashCode/toString`（接口不能声明与 `Object` 公有方法同签名的默认方法）。\n\n3. **抽象类与接口的\"实现义务\"混淆**\n   - 抽象类实现接口时，**可以不实现接口的抽象方法**（把这些方法留给具体子类），但该类必须仍是 `abstract`；一旦具体类没实现完，编译不过。\n   - 抽象类**有构造器但不能被实例化**：`new Employee(...)` 报错，只能通过子类构造链调用；同理 `Payable p = new Payable();` 永远非法，但可以 `new Payable() {...}` 写匿名内部类。\n   - 另外 `Payable.ofTax()` 这类**接口静态方法不会被子接口/实现类继承**，必须用 `Payable.` 调用，写成 `Employee.ofTax()` 会编译错误。",
          timestamp: "2026-12-17 03:29:19",
          skillId: "standard_qa",
          modelName: "deepseek-flash",
          degraded: false,
        },
      ],
    },
  },
  {
    id: "6798c678-c430-45e3-9d49-9c66e17a9ed0",
    keywords: ["快速排序", "快排", "quicksort", "pivot", "分治"],
    session: {
      id: "6798c678-c430-45e3-9d49-9c66e17a9ed0",
      title: "请解释快速排序的核心思想、Java ...",
      skillId: "standard_qa",
      createdAt: "2026-12-17 03:45:28",
      updatedAt: "2026-12-17 03:46:19",
      messages: [
        {
          id: "d14e1350-54da-40c1-9fe0-1f26c910212b",
          role: "user",
          content: "请解释快速排序的核心思想、Java 实现以及平均/最坏时间复杂度与优化思路。",
          timestamp: "2026-12-17 03:46:02",
          skillId: "standard_qa",
          degraded: false,
        },
        {
          id: "a0ebeca3-0f42-4f99-a990-656056069196",
          role: "model",
          content:
            "## 【知识点定义】\n- **核心思想**：快速排序属于**分治排序**。每趟从待排序区间选一个“枢轴（pivot）”，通过分区把区间划分为“小于枢轴”和“大于枢轴”两部分，使枢轴到达最终位置，再递归排序左右子区间。\n- **知识脉络**：它和归并排序同属分治思想，但快速排序是“先分区、后递归”，且通常是**原地排序**；归并排序是“先递归、后合并”，需要额外数组。\n- **时间复杂度**：平均时间 \\(O(n\\log n)\\)，最好 \\(O(n\\log n)\\)；最坏 \\(O(n^2)\\)，通常出现在枢轴划分极不平衡时，如已排序数组固定取端点作枢轴。\n- **空间复杂度**：递归栈平均 \\(O(\\log n)\\)，最坏 \\(O(n)\\)；快速排序是**不稳定排序**。\n- **常见优化**：随机选枢轴或三数取中；重复元素多时用三路划分；小区间改用插入排序；优先递归较短区间以降低栈深度。\n\n## 【代码/实例】\n```java\npublic class QuickSortDemo {\n    public static void quickSort(int[] a, int left, int right) {\n        if (left >= right) return;              // 区间为空或只有一个元素\n\n        int p = partition(a, left, right);      // 分区，p 为枢轴最终位置\n        quickSort(a, left, p - 1);              // 递归左区间\n        quickSort(a, p + 1, right);             // 递归右区间\n    }\n\n    private static int partition(int[] a, int left, int right) {\n        int mid = left + (right - left) / 2;\n\n        // 三数取中：让 a[left] <= a[mid] <= a[right]\n        if (a[left] > a[mid]) swap(a, left, mid);\n        if (a[left] > a[right]) swap(a, left, right);\n        if (a[mid] > a[right]) swap(a, mid, right);\n\n        swap(a, left, mid);                     // 把中位数放到 left 作为枢轴\n        int pivot = a[left];\n        int i = left;\n\n        // Lomuto 分区：小于 pivot 的元素移到左侧\n        for (int j = left + 1; j <= right; j++) {\n            if (a[j] < pivot) {\n                i++;\n                swap(a, i, j);\n            }\n        }\n\n        swap(a, left, i);                       // 枢轴放到最终位置\n        return i;\n    }\n\n    private static void swap(int[] a, int i, int j) {\n        int t = a[i];\n        a[i] = a[j];\n        a[j] = t;\n    }\n}\n```\n示例中已加入**三数取中**，可降低已排序数组导致最坏情况的概率。若数组中重复元素很多，可进一步改为**三路划分**：分成“小于 pivot、等于 pivot、大于 pivot”三段，避免大量相等元素造成退化。\n\n## 【易错点辨析】\n1. **递归区间写错**：分区后枢轴 `p` 已在最终位置，递归应为 `quickSort(a, left, p - 1)` 和 `quickSort(a, p + 1, right)`，不能把 `p` 再包含进去，否则可能死递归或重复排序。\n2. **只记平均复杂度而忽略最坏情况**：固定取端点作枢轴时，已排序或逆序数组可能退化为 \\(O(n^2)\\)；大量重复元素也可能退化。正确做法是随机化枢轴、三数取中，重复多时用三路划分。\n3. **误认为快速排序空间是 \\(O(1)\\) 且稳定**：虽然分区是原地交换，但递归调用需要栈空间，平均 \\(O(\\log n)\\)、最坏 \\(O(n)\\)；并且交换会打乱相等元素的相对次序，因此快速排序是**不稳定排序**。",
          timestamp: "2026-12-17 03:46:19",
          skillId: "standard_qa",
          modelName: "deepseek-flash",
          degraded: false,
        },
      ],
    },
  },
  {
    id: "8e12769e-5716-49d5-980f-83e636998030",
    keywords: ["梯度下降", "学习率", "动量", "momentum", "gradient"],
    session: {
      id: "8e12769e-5716-49d5-980f-83e636998030",
      title: "什么是梯度下降算法？学习率过大或过小...",
      skillId: "standard_qa",
      createdAt: "2026-12-17 03:46:34",
      updatedAt: "2026-12-17 03:46:42",
      messages: [
        {
          id: "60670df8-ac03-457b-9988-81480b54ceda",
          role: "user",
          content: "什么是梯度下降算法？学习率过大或过小会有什么问题？如何结合动量法改进？",
          timestamp: "2026-12-17 03:46:34",
          skillId: "standard_qa",
          degraded: false,
        },
        {
          id: "ff939f02-c7a8-4574-a906-9669c5b24841",
          role: "model",
          content:
            "## 【知识点定义】\n梯度下降算法是一类基于一阶导数的迭代优化算法：在参数空间当前位置计算损失函数梯度，并沿负梯度方向更新参数，使损失逐步减小。其核心更新式为 \\(\\theta_{t+1}=\\theta_t-\\eta\\nabla_\\theta J(\\theta_t)\\)，其中 \\(\\eta\\) 为学习率，决定每次更新的步长。它属于机器学习与深度学习中最基础的优化方法，常与批量/随机/小批量梯度下降、动量法、AdaGrad、Adam 等内容构成优化算法知识脉络。\n\n## 【代码/实例】\n下面用 Python 演示普通梯度下降与动量法在二次函数 \\(J(\\theta)=\\theta^2\\) 上的参数更新。该函数梯度为 \\(2\\theta\\)，最优点为 \\(\\theta=0\\)。\n\n```python\n# 普通梯度下降 vs 动量法\ntheta_gd = 5.0\ntheta_mom = 5.0\nlr = 0.1          # 学习率\nbeta = 0.9        # 动量系数\nv = 0.0           # 速度项\n\nfor t in range(20):\n    # 普通梯度下降\n    grad_gd = 2 * theta_gd\n    theta_gd -= lr * grad_gd\n\n    # 动量法：累积历史梯度方向\n    grad_mom = 2 * theta_mom\n    v = beta * v + (1 - beta) * grad_mom\n    theta_mom -= lr * v\n\nprint(\"普通梯度下降结果:\", theta_gd)\nprint(\"动量法结果:\", theta_mom)\n```\n\n动量法的常见形式为：  \n\\[\nv_t=\\beta v_{t-1}+(1-\\beta)\\nabla J(\\theta_t),\\quad\n\\theta_{t+1}=\\theta_t-\\eta v_t\n\\]\n其中 \\(\\beta\\) 通常取 \\(0.9\\) 左右。它通过累积历史梯度形成“惯性”：在梯度方向一致时加速下降，在方向反复变化时抑制震荡。\n\n## 【易错点辨析】\n1. **学习率过大不等于收敛更快**：学习率过大会导致参数更新步长过大，出现损失震荡、越过最优点甚至发散；学习率过小则收敛很慢，可能长时间停在平坦区域或鞍点附近。正确做法是通过学习率衰减、网格搜索或观察损失曲线来调节。\n2. **动量法不是简单把学习率调大**：动量法引入的是历史梯度累积项，用于平滑更新方向和加速稳定方向；学习率仍控制整体步长，二者作用不同。实际使用时需同时调节 \\(\\eta\\) 与 \\(\\beta\\)。\n3. **忽略梯度方向与符号**：梯度下降是沿负梯度方向更新，即 \\(\\theta\\leftarrow\\theta-\\eta\\nabla J(\\theta)\\)；若写成加号则变成梯度上升，容易导致损失越来越大。实验中也应注意学习率与动量系数的量纲和取值范围。",
          timestamp: "2026-12-17 03:46:42",
          skillId: "standard_qa",
          modelName: "deepseek-flash",
          degraded: false,
        },
      ],
    },
  },
];

// In-memory session store for the static demo site (ordered newest first)
let demoSessions: QaSession[] = [
  structuredClone(DEMO_FLOW_PRESETS[2].session),
  structuredClone(DEMO_FLOW_PRESETS[1].session),
  structuredClone(DEMO_FLOW_PRESETS[0].session),
];

function matchDemoReply(question: string, skillId: string): string {
  const lower = question.toLowerCase();
  for (const preset of DEMO_FLOW_PRESETS) {
    if (preset.keywords.some((kw) => lower.includes(kw.toLowerCase()))) {
      return preset.session.messages[1].content;
    }
  }

  const skill = DEMO_SKILLS.find((s) => s.id === skillId) ?? DEMO_SKILLS[0];
  return [
    `> **离线演示模式提示**：当前为 GitHub Pages 静态演示站，已内置打包 **3 组完整课程答疑流程**（Java 抽象类与接口、快速排序、梯度下降与动量法），无需后端即可体验流式渲染、公式与代码高亮、会话管理及内置控制台。`,
    "",
    `## 【知识点定义】`,
    `您提问了关于「**${question}**」的问题（当前 Skill：**${skill.name}**）。在静态演示模式下，系统不会调用真实大模型 API；如需实时问答，请在本地启动 Spring Boot 后端并配置 Ollama 或云端模型。`,
    "",
    `## 【代码/实例】`,
    "```bash",
    "# 本地启动完整版（JDK 21 + Maven 3.9+）",
    "mvn spring-boot:run",
    "# 浏览器访问 http://localhost:8080 并配置 Ollama / DeepSeek / 通义千问",
    "```",
    "",
    `## 【易错点辨析】`,
    `1. **如何体验完整流式演示**：点击新对话首页的 **3 张预设卡片**（Java 核心 / 数据结构 / 人工智能），或在输入框中包含关键词（如「抽象类」「快速排序」「梯度下降」）即可触发完整流式回放。`,
    `2. **如何直接浏览已打包流程**：在左侧会话历史列表中，已为您预置这 3 组完整问答会话，点击即可查看 Markdown 表格、代码块一键复制与 KaTeX 数学公式渲染效果。`,
  ].join("\n");
}

function buildTxtContent(session: QaSession): string {
  const lines: string[] = [
    "==========================================",
    `会话标题：${session.title}`,
    `会话 ID：${session.id}`,
    `答疑 Skill：${session.skillId}`,
    `更新时间：${session.updatedAt || formatNow()}`,
    "==========================================",
    "",
  ];
  for (const msg of session.messages || []) {
    const label = msg.role === "user" ? "学生提问" : `AI 助教 (${msg.modelName || "demo"})`;
    lines.push(`[${msg.timestamp || ""}] ${label}：`);
    lines.push(msg.content);
    lines.push("");
    lines.push("------------------------------------------");
    lines.push("");
  }
  return lines.join("\n");
}

export function triggerDemoTxtDownload(sessionId: string): boolean {
  const session = demoSessions.find((s) => s.id === sessionId);
  if (!session) return false;
  const content = buildTxtContent(session);
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `course-qa-${session.id.slice(0, 8)}.txt`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  return true;
}

export const demoApi = {
  async getMeta(): Promise<ApiResult<MetaData>> {
    return {
      success: true,
      message: "ok",
      data: {
        skills: DEMO_SKILLS,
        defaultSkillId: "standard_qa",
        maxQuestionLength: 1000,
        maxTitleLength: 50,
      },
    };
  },

  async testConnection(config: ModelConfig): Promise<ApiResult<TestConnectionData>> {
    await new Promise((r) => setTimeout(r, 300));
    const msg = `演示模式连接模拟成功（${config.modelName || "deepseek-flash"}）`;
    return {
      success: true,
      message: msg,
      data: {
        connected: true,
        message: msg,
        latencyMs: 42,
      },
    };
  },

  async listSessions(): Promise<ApiResult<QaSession[]>> {
    return {
      success: true,
      message: "ok",
      data: demoSessions.map((s) => ({
        ...s,
        messages: [...(s.messages || [])],
      })),
    };
  },

  async getSession(sessionId: string): Promise<ApiResult<QaSession>> {
    const found = demoSessions.find((s) => s.id === sessionId);
    if (!found) {
      return { success: false, message: "会话不存在" };
    }
    return {
      success: true,
      message: "ok",
      data: structuredClone(found),
    };
  },

  async createSession(title: string, skillId: string): Promise<ApiResult<QaSession>> {
    const now = formatNow();
    const created: QaSession = {
      id: crypto.randomUUID ? crypto.randomUUID() : `demo-${Date.now()}`,
      title: title || "新对话",
      skillId: skillId || "standard_qa",
      createdAt: now,
      updatedAt: now,
      messages: [],
    };
    demoSessions = [created, ...demoSessions];
    return { success: true, message: "ok", data: structuredClone(created) };
  },

  async renameSession(sessionId: string, title: string): Promise<ApiResult<QaSession>> {
    const found = demoSessions.find((s) => s.id === sessionId);
    if (!found) return { success: false, message: "会话不存在" };
    found.title = title;
    found.updatedAt = formatNow();
    return { success: true, message: "ok", data: structuredClone(found) };
  },

  async deleteSession(sessionId: string): Promise<ApiResult<void>> {
    demoSessions = demoSessions.filter((s) => s.id !== sessionId);
    return { success: true, message: "ok" };
  },

  async exportSession(sessionId: string): Promise<ApiResult<ExportResult>> {
    const ok = triggerDemoTxtDownload(sessionId);
    if (!ok) {
      return { success: false, message: "当前会话暂无可导出内容" };
    }
    const fileName = `course-qa-${sessionId.slice(0, 8)}.txt`;
    return {
      success: true,
      message: "ok",
      data: {
        fileName,
        filePath: `浏览器已直接下载 ${fileName}`,
      },
    };
  },

  async execConsole(payload: {
    command: string;
    sessionId: string | null;
    skillId: string;
    modelConfig: ModelConfig;
  }): Promise<ApiResult<ConsoleResponse>> {
    const trimmed = payload.command.trim();
    const lower = trimmed.toLowerCase();
    const skillId = payload.skillId || "standard_qa";
    const sessionId = payload.sessionId ?? undefined;
    const skillName = DEMO_SKILLS.find((s) => s.id === skillId)?.name || "通用三段式答疑";

    if (!trimmed) {
      return {
        success: true,
        message: "ok",
        data: {
          output: "请输入指令或课程问题，输入 help 查看菜单。",
          sessionId,
          skillId,
          clearScreen: false,
          syncUi: false,
          degraded: false,
        },
      };
    }

    if (lower === "help" || lower === "menu" || lower === "?") {
      return {
        success: true,
        message: "ok",
        data: {
          output: [
            "================ 智能课程知识点答疑控制台 (Demo) ================",
            `当前 Skill：${skillName}`,
            "演示模式：已内置 3 组完整课程答疑流程（Java / 快排 / 梯度下降）",
            "",
            "可用指令：",
            "  <直接输入问题>   向助教提问（支持关键词触发 3 组预设流程）",
            "  skills           查看所有内置 Skill 角色模板",
            "  skill <id>       切换当前 Skill（如 skill standard_qa）",
            "  new [标题]       开启新对话",
            "  sessions         查看已有会话列表",
            "  export           将当前会话导出为 .txt 文件",
            "  test             测试演示模型连接",
            "  clear            清空终端屏幕",
            "  help             显示本帮助菜单",
            "=================================================================",
          ].join("\n"),
          sessionId,
          skillId,
          clearScreen: false,
          syncUi: false,
          degraded: false,
        },
      };
    }

    if (lower === "clear" || lower === "cls") {
      return {
        success: true,
        message: "ok",
        data: {
          output: "",
          sessionId,
          skillId,
          clearScreen: true,
          syncUi: false,
          degraded: false,
        },
      };
    }

    if (lower === "skills") {
      const lines = ["可用 Skill 列表："];
      for (const s of DEMO_SKILLS) {
        const cur = s.id === skillId ? " [当前]" : "";
        lines.push(`  - ${s.id.padEnd(18)} | ${s.name}${cur}\n    ${s.description}`);
      }
      lines.push("用法：skill <Skill编号> 切换当前技能");
      return {
        success: true,
        message: "ok",
        data: {
          output: lines.join("\n"),
          sessionId,
          skillId,
          clearScreen: false,
          syncUi: false,
          degraded: false,
        },
      };
    }

    if (lower.startsWith("skill ")) {
      const target = trimmed.slice(6).trim();
      const found = DEMO_SKILLS.find((s) => s.id === target);
      if (!found) {
        return {
          success: true,
          message: "ok",
          data: {
            output: `未找到 Skill：${target}，请输入 skills 查看可选列表。`,
            sessionId,
            skillId,
            clearScreen: false,
            syncUi: false,
            degraded: false,
          },
        };
      }
      return {
        success: true,
        message: "ok",
        data: {
          output: `已切换 Skill 为：${found.name} (${found.id})`,
          sessionId,
          skillId: found.id,
          clearScreen: false,
          syncUi: true,
          degraded: false,
        },
      };
    }

    if (lower === "sessions") {
      const lines = [`当前会话列表（共 ${demoSessions.length} 条）：`];
      demoSessions.forEach((s, i) => {
        const mark = s.id === sessionId ? "*" : " ";
        lines.push(
          `${mark} ${i + 1}. [${s.id.slice(0, 8)}] ${s.title}（${s.messages.length} 条消息，更新于 ${s.updatedAt || ""}）`
        );
      });
      return {
        success: true,
        message: "ok",
        data: {
          output: lines.join("\n"),
          sessionId,
          skillId,
          clearScreen: false,
          syncUi: false,
          degraded: false,
        },
      };
    }

    if (lower === "new" || lower.startsWith("new ")) {
      const title = lower === "new" ? "新对话" : trimmed.slice(4).trim();
      const res = await demoApi.createSession(title, skillId);
      const created = res.data!;
      return {
        success: true,
        message: "ok",
        data: {
          output: `已开启新对话：${created.title} [${created.id.slice(0, 8)}]`,
          sessionId: created.id,
          skillId: created.skillId,
          clearScreen: false,
          syncUi: true,
          degraded: false,
        },
      };
    }

    if (lower === "test") {
      return {
        success: true,
        message: "ok",
        data: {
          output: `演示模式连接正常（${payload.modelConfig.modelName || "deepseek-flash"}）`,
          sessionId,
          skillId,
          clearScreen: false,
          syncUi: false,
          degraded: false,
        },
      };
    }

    if (lower === "export") {
      const targetId = sessionId || demoSessions[0]?.id;
      if (!targetId || !triggerDemoTxtDownload(targetId)) {
        return {
          success: true,
          message: "ok",
          data: {
            output: "当前会话暂无可导出的问答记录。",
            sessionId,
            skillId,
            clearScreen: false,
            syncUi: false,
            degraded: false,
          },
        };
      }
      return {
        success: true,
        message: "ok",
        data: {
          output: `导出成功！已触发浏览器下载 course-qa-${targetId.slice(0, 8)}.txt`,
          sessionId: targetId,
          skillId,
          clearScreen: false,
          syncUi: false,
          degraded: false,
          exportedPath: `course-qa-${targetId.slice(0, 8)}.txt`,
        },
      };
    }

    // Treat as question
    const question = lower.startsWith("ask ") ? trimmed.slice(4).trim() : trimmed;
    const answer = matchDemoReply(question, skillId);
    const now = formatNow();
    let session = sessionId
      ? demoSessions.find((s) => s.id === sessionId)
      : undefined;
    if (!session) {
      const title = question.length > 20 ? `${question.slice(0, 20)}...` : question;
      const res = await demoApi.createSession(title, skillId);
      session = demoSessions.find((s) => s.id === res.data!.id)!;
    }
    session.messages.push(
      {
        id: `user-${Date.now()}`,
        role: "user",
        content: question,
        timestamp: now,
        skillId,
      },
      {
        id: `model-${Date.now() + 1}`,
        role: "model",
        content: answer,
        timestamp: now,
        skillId,
        modelName: payload.modelConfig.modelName || "deepseek-flash",
        degraded: false,
      }
    );
    session.updatedAt = now;

    return {
      success: true,
      message: "ok",
      data: {
        output: answer,
        sessionId: session.id,
        skillId,
        clearScreen: false,
        syncUi: true,
        degraded: false,
      },
    };
  },
};

export async function demoStreamAsk(
  payload: {
    sessionId: string | null;
    question: string;
    skillId: string;
    modelConfig: ModelConfig;
    replaceLastTurn: boolean;
  },
  signal: AbortSignal,
  callbacks: StreamCallbacks
): Promise<{ receivedTerminalEvent: boolean }> {
  const now = formatNow();
  let session = payload.sessionId
    ? demoSessions.find((s) => s.id === payload.sessionId)
    : undefined;

  if (!session) {
    const title =
      payload.question.length > 22
        ? `${payload.question.slice(0, 22)}...`
        : payload.question;
    session = {
      id: crypto.randomUUID ? crypto.randomUUID() : `demo-${Date.now()}`,
      title,
      skillId: payload.skillId || "standard_qa",
      createdAt: now,
      updatedAt: now,
      messages: [],
    };
    demoSessions = [session, ...demoSessions];
  } else if (payload.replaceLastTurn) {
    while (
      session.messages.length > 0 &&
      session.messages[session.messages.length - 1].role !== "user"
    ) {
      session.messages.pop();
    }
    if (
      session.messages.length > 0 &&
      session.messages[session.messages.length - 1].role === "user"
    ) {
      session.messages.pop();
    }
  }

  const userMsg: ChatMessage = {
    id: `user-${Date.now()}`,
    role: "user",
    content: payload.question,
    timestamp: now,
    skillId: payload.skillId,
  };
  session.messages.push(userMsg);
  session.updatedAt = now;

  callbacks.onMeta?.({
    sessionId: session.id,
    sessionTitle: session.title,
  });

  const fullReply = matchDemoReply(payload.question, payload.skillId);
  const chunkSize = 18;

  for (let i = 0; i < fullReply.length; i += chunkSize) {
    if (signal.aborted) {
      const err = new Error("Aborted");
      err.name = "AbortError";
      throw err;
    }
    const chunk = fullReply.slice(i, i + chunkSize);
    callbacks.onChunk?.(chunk);
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(resolve, 18);
      signal.addEventListener(
        "abort",
        () => {
          clearTimeout(timer);
          const err = new Error("Aborted");
          err.name = "AbortError";
          reject(err);
        },
        { once: true }
      );
    });
  }

  const modelMessage: ChatMessage = {
    id: `model-${Date.now()}`,
    role: "model",
    content: fullReply,
    timestamp: formatNow(),
    skillId: payload.skillId,
    modelName: payload.modelConfig.modelName || "deepseek-flash",
    degraded: false,
  };
  session.messages.push(modelMessage);
  session.updatedAt = modelMessage.timestamp || formatNow();

  callbacks.onDone?.({
    modelMessage,
    sessionId: session.id,
    sessionTitle: session.title,
  });

  return { receivedTerminalEvent: true };
}
