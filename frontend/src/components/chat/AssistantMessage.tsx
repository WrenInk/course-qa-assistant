import { AlertCircle, Check, Copy, RotateCcw } from "lucide-react";
import {
  ActionBarPrimitive,
  MessagePrimitive,
  useAuiState,
} from "@assistant-ui/react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { BrandMark } from "@/components/layout/BrandMark";
import { MarkdownText } from "@/components/chat/MarkdownText";
import { cn } from "@/lib/utils";
import { useChatStore } from "@/store/chat-store";

export function AssistantMessage() {
  const isLast = useAuiState((s) => s.message.isLast);
  const custom = useAuiState(
    (s) => s.message.metadata?.custom as Record<string, unknown> | undefined
  );
  const contentParts = useAuiState((s) => s.message.content);
  const isRunning = useChatStore((s) => s.isRunning);

  const degraded = Boolean(custom?.degraded);
  const isStreaming = Boolean(custom?.isStreaming);
  const modelName = typeof custom?.modelName === "string" ? custom.modelName : "";
  const timestamp = typeof custom?.timestamp === "string" ? custom.timestamp : "";

  const hasText = contentParts.some(
    (p) => p.type === "text" && p.text.trim().length > 0
  );

  return (
    <MessagePrimitive.Root className="group/msg mb-10 flex w-full animate-fade-up items-start gap-4">
      {/* Avatar */}
      {degraded ? (
        <div
          className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-destructive text-white select-none"
          aria-hidden="true"
        >
          <AlertCircle className="h-4 w-4" />
        </div>
      ) : (
        <BrandMark className="mt-0.5 h-7 w-7" />
      )}

      {/* Content */}
      <div className="min-w-0 flex-1">
        <div
          className={cn(
            degraded &&
              "rounded-2xl border border-destructive/30 bg-destructive/5 p-4"
          )}
        >
          {isStreaming && !hasText ? (
            <div className="flex h-7 items-center gap-1" aria-label="正在思考中">
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className="h-1.5 w-1.5 animate-blink rounded-full bg-ink-faint"
                  style={{ animationDelay: `${i * 0.18}s` }}
                />
              ))}
            </div>
          ) : (
            <div className="relative">
              <MessagePrimitive.Parts
                components={{
                  Text: MarkdownText,
                }}
              />
              {isStreaming && (
                <span className="streaming-cursor" aria-hidden="true" />
              )}
            </div>
          )}
        </div>

        {/* Meta + Hover Action Bar */}
        {!isStreaming && (
          <div className="-ml-1.5 mt-3 flex flex-wrap items-center gap-1.5 text-ink-faint opacity-100 transition md:opacity-0 md:group-hover/msg:opacity-100 focus-within:opacity-100">
            <ActionBarPrimitive.Root className="flex items-center gap-0.5">
              <Tooltip>
                <TooltipTrigger asChild>
                  <ActionBarPrimitive.Copy asChild>
                    <button
                      type="button"
                      aria-label="复制回答"
                      className="rounded-lg p-1.5 transition hover:bg-surface-muted hover:text-ink cursor-pointer"
                    >
                      <MessagePrimitive.If copied>
                        <Check className="h-4 w-4 text-emerald-600" />
                      </MessagePrimitive.If>
                      <MessagePrimitive.If copied={false}>
                        <Copy className="h-4 w-4" />
                      </MessagePrimitive.If>
                    </button>
                  </ActionBarPrimitive.Copy>
                </TooltipTrigger>
                <TooltipContent>复制回答</TooltipContent>
              </Tooltip>

              {isLast && !isRunning && (
                <ActionBarPrimitive.Reload asChild>
                  <button
                    type="button"
                    aria-label={degraded ? "超时/失败重试" : "重新生成"}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs transition cursor-pointer",
                      degraded
                        ? "bg-destructive text-white hover:opacity-90"
                        : "hover:bg-surface-muted hover:text-ink"
                    )}
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>{degraded ? "超时/失败重试" : "重新生成"}</span>
                  </button>
                </ActionBarPrimitive.Reload>
              )}
            </ActionBarPrimitive.Root>

            {(modelName || timestamp) && (
              <span className="ml-1 text-[11px] text-ink-faint">
                {modelName}
                {modelName && timestamp ? " · " : ""}
                {timestamp}
              </span>
            )}
          </div>
        )}
      </div>
    </MessagePrimitive.Root>
  );
}
