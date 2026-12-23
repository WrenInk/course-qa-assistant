import { useMemo } from "react";
import { Check, Copy, Pencil } from "lucide-react";
import {
  ActionBarPrimitive,
  ComposerPrimitive,
  MessagePrimitive,
  useAuiState,
} from "@assistant-ui/react";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useChatStore } from "@/store/chat-store";

function EditComposer() {
  return (
    <div className="my-2 ml-auto w-full max-w-2xl">
      <ComposerPrimitive.Root className="rounded-2xl border border-hairline bg-card p-3 shadow-composer">
        <ComposerPrimitive.Input
          aria-label="编辑上一轮提问"
          className="w-full resize-none bg-transparent text-[15px] leading-7 text-ink outline-none min-h-[56px] max-h-[200px]"
          autoFocus
        />
        <div className="mt-2.5 flex items-center justify-end gap-2">
          <ComposerPrimitive.Cancel asChild>
            <Button variant="outline" size="sm" className="h-8 rounded-lg text-xs">
              取消
            </Button>
          </ComposerPrimitive.Cancel>
          <ComposerPrimitive.Send asChild>
            <Button
              size="sm"
              className="h-8 rounded-lg bg-ink text-xs text-surface hover:opacity-90"
            >
              保存并重新生成
            </Button>
          </ComposerPrimitive.Send>
        </div>
      </ComposerPrimitive.Root>
    </div>
  );
}

export function UserMessage() {
  const messageId = useAuiState((s) => s.message.id);
  const custom = useAuiState(
    (s) => s.message.metadata?.custom as Record<string, unknown> | undefined
  );
  const isRunning = useChatStore((s) => s.isRunning);
  const messages = useChatStore((s) => s.activeSession?.messages);

  const isLastUser = useMemo(() => {
    if (!messages || messages.length === 0) return false;
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === "user") {
        const expectedId = messages[i].id || `msg-${i}`;
        return expectedId === messageId;
      }
    }
    return false;
  }, [messages, messageId]);

  const timestamp = typeof custom?.timestamp === "string" ? custom.timestamp : "";

  return (
    <MessagePrimitive.Root
      data-turn-anchor={messageId}
      className="group mb-7 flex w-full animate-fade-up flex-col items-end scroll-mt-4"
    >
      <div className="max-w-[85%] whitespace-pre-wrap break-words rounded-3xl bg-surface-muted px-5 py-2.5 text-[15px] leading-7 text-ink">
        <MessagePrimitive.Parts />
      </div>

      <div className="mt-1.5 flex items-center gap-2 text-[11px] text-ink-faint opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
        {timestamp && <span className="font-mono tabular-nums">{timestamp}</span>}

        <ActionBarPrimitive.Root className="flex items-center gap-0.5">
          <Tooltip>
            <TooltipTrigger asChild>
              <ActionBarPrimitive.Copy asChild>
                <button
                  type="button"
                  aria-label="复制提问"
                  className="rounded-lg p-1 text-ink-faint transition hover:bg-surface-muted hover:text-ink cursor-pointer"
                >
                  <MessagePrimitive.If copied>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  </MessagePrimitive.If>
                  <MessagePrimitive.If copied={false}>
                    <Copy className="h-3.5 w-3.5" />
                  </MessagePrimitive.If>
                </button>
              </ActionBarPrimitive.Copy>
            </TooltipTrigger>
            <TooltipContent>复制</TooltipContent>
          </Tooltip>

          {isLastUser && !isRunning && (
            <Tooltip>
              <TooltipTrigger asChild>
                <ActionBarPrimitive.Edit asChild>
                  <button
                    type="button"
                    aria-label="编辑上一轮提问"
                    className="inline-flex items-center gap-1 rounded-lg px-1.5 py-1 text-[11px] text-ink-faint transition hover:bg-surface-muted hover:text-ink cursor-pointer"
                  >
                    <Pencil className="h-3 w-3" />
                    <span>编辑</span>
                  </button>
                </ActionBarPrimitive.Edit>
              </TooltipTrigger>
              <TooltipContent>编辑上一轮提问并重新生成</TooltipContent>
            </Tooltip>
          )}
        </ActionBarPrimitive.Root>
      </div>
    </MessagePrimitive.Root>
  );
}

export function UserMessageWithEdit() {
  const isEditing = useAuiState((s) => s.composer.isEditing);
  return isEditing ? <EditComposer /> : <UserMessage />;
}
