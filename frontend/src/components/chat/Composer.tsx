import { useState } from "react";
import { ArrowUp, Square } from "lucide-react";
import { ComposerPrimitive, useAuiState } from "@assistant-ui/react";
import { SkillPicker } from "@/components/skill/SkillPicker";
import { cn } from "@/lib/utils";
import { useChatStore } from "@/store/chat-store";

interface ComposerProps {
  embedded?: boolean;
  autoFocus?: boolean;
}

export function Composer({ embedded = false, autoFocus = false }: ComposerProps) {
  const maxQuestionLength = useChatStore((s) => s.maxQuestionLength);
  const validationHint = useChatStore((s) => s.validationHint);
  const setValidationHint = useChatStore((s) => s.setValidationHint);
  const isRunning = useChatStore((s) => s.isRunning);

  const [focused, setFocused] = useState(false);

  const inputText = useAuiState((s) => s.composer.text);
  const charCount = inputText.trim().length;
  const overLimit = charCount > maxQuestionLength;
  const canSend = charCount > 0 && !overLimit && !isRunning;

  return (
    <div
      className={cn(
        "w-full",
        !embedded && "mx-auto max-w-[760px]"
      )}
    >
      {/* Validation hint */}
      {(overLimit || validationHint) && (
        <div
          role="status"
          className="mb-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs text-amber-800 dark:text-amber-300"
        >
          {overLimit
            ? `输入已超过上限 ${maxQuestionLength} 字（当前 ${charCount} 字），请精简后再发送。`
            : validationHint}
        </div>
      )}

      {/* Floating rounded editorial composer (robocon-rag-agent / Claude style) */}
      <ComposerPrimitive.Root
        className={cn(
          "rounded-[26px] bg-card px-3 pt-3 pb-2.5 transition-shadow",
          focused ? "shadow-composer-focus" : "shadow-composer"
        )}
      >
        <ComposerPrimitive.Input
          autoFocus={autoFocus}
          placeholder="输入课程知识点问题、代码疑惑或待解答题目…"
          aria-label="输入课程知识点问题"
          disabled={isRunning}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onChange={() => {
            if (validationHint) setValidationHint(null);
          }}
          className="block max-h-[220px] min-h-[28px] w-full resize-none bg-transparent px-2 text-[15px] leading-7 text-ink outline-none placeholder:text-ink-faint"
        />

        <div className="mt-2 flex items-center justify-between gap-2">
          <SkillPicker />

          <div className="flex items-center gap-2.5">
            {charCount > 0 && (
              <span
                className={cn(
                  "font-mono text-[11px] tabular-nums",
                  overLimit ? "font-semibold text-destructive" : "text-ink-faint"
                )}
              >
                {charCount} / {maxQuestionLength}
              </span>
            )}

            <span className="hidden text-xs text-ink-faint sm:inline">
              {isRunning ? "正在生成…" : "Shift + Enter 换行"}
            </span>

            {isRunning ? (
              <ComposerPrimitive.Cancel asChild>
                <button
                  type="button"
                  aria-label="停止生成"
                  title="停止生成 (Esc)"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-destructive text-white transition hover:opacity-90 cursor-pointer"
                >
                  <Square className="h-3.5 w-3.5 fill-current" />
                </button>
              </ComposerPrimitive.Cancel>
            ) : (
              <ComposerPrimitive.Send asChild>
                <button
                  type="submit"
                  disabled={!canSend}
                  aria-label="发送问题"
                  title="发送"
                  className={cn(
                    "flex h-8 w-8 items-center justify-center rounded-full transition",
                    canSend
                      ? "bg-ink text-surface hover:opacity-85 cursor-pointer"
                      : "cursor-not-allowed bg-surface-active text-ink-faint"
                  )}
                >
                  <ArrowUp className="h-[18px] w-[18px]" strokeWidth={2.4} />
                </button>
              </ComposerPrimitive.Send>
            )}
          </div>
        </div>
      </ComposerPrimitive.Root>
    </div>
  );
}
