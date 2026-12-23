import { BookOpenCheck, Code2, Cpu } from "lucide-react";
import { BrandMark } from "@/components/layout/BrandMark";
import { Composer } from "@/components/chat/Composer";
import { IS_DEMO_MODE } from "@/lib/demo-data";
import { useChatStore } from "@/store/chat-store";

const STARTER_PROMPTS = [
  {
    icon: BookOpenCheck,
    label: "Java 核心",
    text: "请讲解 Java 中抽象类与接口的区别及各自使用场景，并给出代码示例与易错点辨析。",
  },
  {
    icon: Code2,
    label: "数据结构",
    text: "请解释快速排序的核心思想、Java 实现以及平均/最坏时间复杂度与优化思路。",
  },
  {
    icon: Cpu,
    label: "人工智能",
    text: "什么是梯度下降算法？学习率过大或过小会有什么问题？如何结合动量法改进？",
  },
];

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 6) return "夜深了";
  if (h < 11) return "早上好";
  if (h < 14) return "中午好";
  if (h < 18) return "下午好";
  return "晚上好";
}

export function Welcome() {
  const sendQuestion = useChatStore((s) => s.sendQuestion);

  return (
    <div className="flex h-full flex-1 flex-col overflow-y-auto">
      <div className="mx-auto flex w-full max-w-[720px] flex-1 flex-col justify-center px-4 pt-[10vh] pb-6">
        {/* BrandMark + Serif Greeting */}
        <div className="mb-8 flex animate-fade-up items-center justify-center gap-3">
          <BrandMark className="h-9 w-9" />
          <h1 className="font-serif text-[26px] sm:text-[30px] font-medium tracking-tight text-ink">
            {getGreeting()}，想学哪个知识点？
          </h1>
        </div>

        {/* Centered Floating Composer */}
        <div className="animate-fade-up [animation-delay:60ms]">
          <Composer embedded autoFocus />
        </div>

        {/* 3-Column Starter Prompt Cards */}
        <div className="mt-6 grid animate-fade-up grid-cols-1 gap-2.5 [animation-delay:120ms] sm:grid-cols-3">
          {STARTER_PROMPTS.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => sendQuestion(item.text, false)}
              className="group flex flex-col gap-2 rounded-2xl border border-hairline bg-card p-3.5 text-left transition hover:border-ink/15 hover:bg-surface-muted cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ink">
                <item.icon className="h-4 w-4 text-terracotta" />
                {item.label}
              </span>
              <span className="line-clamp-3 text-[13px] leading-relaxed text-ink-muted group-hover:text-ink/80">
                {item.text}
              </span>
            </button>
          ))}
        </div>

        {IS_DEMO_MODE && (
          <p className="mt-4 animate-fade-up text-center text-xs text-ink-muted [animation-delay:180ms]">
            演示模式已打包以上 3 组完整课程答疑流程：点击卡片即可流式回放，或从左侧会话列表直接查阅。
          </p>
        )}
      </div>
    </div>
  );
}
