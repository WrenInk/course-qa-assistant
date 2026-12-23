import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown } from "lucide-react";
import { ThreadPrimitive } from "@assistant-ui/react";
import { Welcome } from "@/components/chat/Welcome";
import { UserMessageWithEdit } from "@/components/chat/UserMessage";
import { AssistantMessage } from "@/components/chat/AssistantMessage";
import { Composer } from "@/components/chat/Composer";
import { TurnNavRail, type ChatTurn } from "@/components/chat/TurnNavRail";
import { useChatStore } from "@/store/chat-store";
import type { ChatMessage } from "@/lib/types";

const EMPTY_MESSAGES: ChatMessage[] = [];

export function Thread() {
  const rawMessages = useChatStore((s) => s.activeSession?.messages);
  const messages = rawMessages ?? EMPTY_MESSAGES;
  const isRunning = useChatStore((s) => s.isRunning);
  const hasMessages = messages.length > 0;

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const programmaticScrollUntilRef = useRef<number>(0);

  const turns = useMemo<ChatTurn[]>(() => {
    const out: ChatTurn[] = [];
    let i = 0;
    while (i < messages.length) {
      const m = messages[i];
      const msgId = m.id || `msg-${i}`;
      if (m.role === "user") {
        const next = messages[i + 1];
        if (next && next.role !== "user") {
          out.push({
            turnIndex: out.length + 1,
            key: msgId,
            targetMessageId: msgId,
            userMessage: m,
            assistantMessage: next,
          });
          i += 2;
        } else {
          out.push({
            turnIndex: out.length + 1,
            key: msgId,
            targetMessageId: msgId,
            userMessage: m,
            assistantMessage: null,
          });
          i += 1;
        }
      } else {
        out.push({
          turnIndex: out.length + 1,
          key: msgId,
          targetMessageId: msgId,
          userMessage: null,
          assistantMessage: m,
        });
        i += 1;
      }
    }
    return out;
  }, [messages]);

  const [activeTurnIndex, setActiveTurnIndex] = useState<number>(turns.length);

  useEffect(() => {
    setActiveTurnIndex(turns.length);
  }, [turns.length]);

  useEffect(() => {
    const container = viewportRef.current;
    if (!container || turns.length === 0) return;

    let rafId: number | null = null;
    const detectVisibleTurn = () => {
      rafId = null;
      if (Date.now() < programmaticScrollUntilRef.current) return;

      const cRect = container.getBoundingClientRect();
      const anchorY = cRect.top + cRect.height * 0.34;
      let bestTurn: ChatTurn | null = null;
      let bestDist = Number.POSITIVE_INFINITY;

      for (const turn of turns) {
        const el = container.querySelector<HTMLElement>(
          `[data-turn-anchor="${CSS.escape(turn.targetMessageId)}"]`
        );
        if (!el) continue;
        const r = el.getBoundingClientRect();
        const dist = Math.abs(r.top - anchorY);
        if (dist < bestDist) {
          bestDist = dist;
          bestTurn = turn;
        }
      }

      if (bestTurn) {
        setActiveTurnIndex(bestTurn.turnIndex);
      }
    };

    const onScroll = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(detectVisibleTurn);
      }
    };

    container.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      container.removeEventListener("scroll", onScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [turns]);

  const handleSelectTurn = useCallback((turn: ChatTurn) => {
    const container = viewportRef.current;
    if (!container) return;
    setActiveTurnIndex(turn.turnIndex);
    programmaticScrollUntilRef.current = Date.now() + 550;
    const el = container.querySelector<HTMLElement>(
      `[data-turn-anchor="${CSS.escape(turn.targetMessageId)}"]`
    );
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  return (
    <ThreadPrimitive.Root className="relative flex h-full min-w-0 flex-1 flex-col overflow-hidden bg-surface">
      {!hasMessages && !isRunning ? (
        <Welcome />
      ) : (
        <>
          <div className="relative flex min-h-0 flex-1 overflow-hidden">
            <TurnNavRail
              turns={turns}
              activeTurnIndex={activeTurnIndex}
              onSelectTurn={handleSelectTurn}
            />

            <ThreadPrimitive.Viewport
              ref={viewportRef}
              className="relative flex-1 overflow-y-auto scroll-smooth"
            >
              <div className="mx-auto w-full max-w-[760px] px-4 pt-4 pb-16 sm:px-6">
                <ThreadPrimitive.Messages
                  components={{
                    UserMessage: UserMessageWithEdit,
                    AssistantMessage: AssistantMessage,
                  }}
                />
              </div>

              <ThreadPrimitive.ScrollToBottom asChild>
                <button
                  type="button"
                  aria-label="回到底部"
                  className="sticky bottom-3 left-1/2 flex h-8 w-8 -translate-x-1/2 items-center justify-center rounded-full border border-hairline bg-card text-ink-muted shadow-pop transition hover:bg-surface-muted hover:text-ink disabled:hidden cursor-pointer"
                >
                  <ArrowDown className="h-4 w-4" />
                </button>
              </ThreadPrimitive.ScrollToBottom>
            </ThreadPrimitive.Viewport>
          </div>

          {/* Bottom floating composer with soft top fade */}
          <div className="relative shrink-0 px-4 pb-3 sm:px-6">
            <div className="pointer-events-none absolute inset-x-0 -top-8 h-8 bg-gradient-to-t from-surface to-transparent" />
            <Composer />
            <p className="mt-2 text-center text-[11px] text-ink-faint">
              多轮上下文记忆已开启 · AI 生成内容仅供课程学习参考
            </p>
          </div>
        </>
      )}
    </ThreadPrimitive.Root>
  );
}
