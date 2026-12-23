import { memo, useState } from "react";
import { Check, Copy } from "lucide-react";
import {
  MarkdownTextPrimitive,
  type CodeHeaderProps,
} from "@assistant-ui/react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import rehypeHighlight from "rehype-highlight";
import { cn } from "@/lib/utils";

function CodeHeader({ language, code }: CodeHeaderProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="flex items-center justify-between border-b border-white/10 bg-[#272522] px-3.5 py-1.5 text-xs text-zinc-400">
      <span className="font-mono font-medium lowercase">
        {language || "code"}
      </span>
      <button
        type="button"
        onClick={handleCopy}
        className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium text-zinc-400 transition-colors hover:bg-white/10 hover:text-zinc-100 cursor-pointer"
        aria-label="复制代码"
      >
        {copied ? (
          <>
            <Check className="h-3 w-3 text-emerald-400" />
            <span className="text-emerald-400">已复制</span>
          </>
        ) : (
          <>
            <Copy className="h-3 w-3" />
            <span>复制代码</span>
          </>
        )}
      </button>
    </div>
  );
}

const MarkdownTextImpl = () => {
  return (
    <MarkdownTextPrimitive
      remarkPlugins={[remarkGfm, remarkMath]}
      rehypePlugins={[rehypeKatex, rehypeHighlight]}
      className={cn("qa-prose")}
      components={{
        CodeHeader,
        pre: ({ children, ...props }) => (
          <div className="my-4 overflow-hidden rounded-xl bg-[#1f1e1c]">
            <pre {...props}>{children}</pre>
          </div>
        ),
      }}
    />
  );
};

export const MarkdownText = memo(MarkdownTextImpl);
