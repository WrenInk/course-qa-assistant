import { useState } from "react";
import type { ChatMessage } from "@/lib/types";

export interface ChatTurn {
  turnIndex: number; // 1-based
  key: string;
  targetMessageId: string;
  userMessage: ChatMessage | null;
  assistantMessage: ChatMessage | null;
}

interface TurnNavRailProps {
  turns: ChatTurn[];
  activeTurnIndex: number;
  onSelectTurn: (turn: ChatTurn) => void;
}

function stripMarkdownPreview(raw: string): string {
  return raw
    .replace(/```[\s\S]*?```/g, "[代码]")
    .replace(/[#>*`_~-]{1,3}/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function TurnNavRail({
  turns,
  activeTurnIndex,
  onSelectTurn,
}: TurnNavRailProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (turns.length === 0) return null;

  return (
    <div
      className="pointer-events-auto relative z-20 hidden sm:flex h-full w-6 shrink-0 flex-col items-center justify-center py-6 pl-1 select-none"
      onMouseLeave={() => setHoveredIdx(null)}
    >
      <div className="relative flex flex-col items-center gap-1.5">
        {turns.map((turn, i) => {
          const isActive = turn.turnIndex === activeTurnIndex;
          const isHovered = hoveredIdx === i;
          const questionTitle =
            turn.userMessage?.content?.trim() || `第 ${turn.turnIndex} 轮对话`;
          const answerPreview = turn.assistantMessage?.content
            ? stripMarkdownPreview(turn.assistantMessage.content)
            : "正在生成回答…";
          const timeStr =
            turn.userMessage?.timestamp ||
            turn.assistantMessage?.timestamp ||
            "";

          return (
            <div
              key={turn.key}
              className="relative flex items-center justify-center"
              onMouseEnter={() => setHoveredIdx(i)}
            >
              <button
                type="button"
                onClick={() => onSelectTurn(turn)}
                aria-label={`跳转到第 ${turn.turnIndex} 轮对话`}
                className="flex h-3 w-4 items-center justify-center focus:outline-none cursor-pointer"
              >
                <span
                  className={`block rounded-full transition-all duration-150 ${
                    isActive
                      ? "h-[7px] w-[7px] bg-ink"
                      : isHovered
                        ? "h-[7px] w-[7px] bg-ink/70"
                        : "h-[5px] w-[5px] bg-ink-faint/60"
                  }`}
                />
              </button>

              {isHovered && (
                <div
                  onClick={() => onSelectTurn(turn)}
                  className="pointer-events-auto absolute top-1/2 left-6 z-30 w-[280px] -translate-y-1/2 cursor-pointer rounded-2xl border border-hairline bg-popover p-3.5 text-left shadow-pop transition"
                >
                  <p className="line-clamp-2 text-[13.5px] font-semibold leading-snug text-ink">
                    {questionTitle}
                  </p>
                  <p className="mt-1.5 line-clamp-3 text-[12px] leading-relaxed text-ink-muted">
                    {answerPreview}
                  </p>
                  <div className="mt-2.5 flex items-center justify-between text-[11px] text-ink-faint">
                    <span className="tabular-nums">
                      {turn.turnIndex} of {turns.length}
                    </span>
                    <span className="font-mono tabular-nums">{timeStr}</span>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
