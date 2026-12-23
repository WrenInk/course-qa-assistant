import { useMemo } from "react";
import {
  useExternalStoreRuntime,
  type AppendMessage,
  type ThreadMessageLike,
} from "@assistant-ui/react";
import { useChatStore } from "@/store/chat-store";
import { parseBackendDate } from "@/lib/utils";
import type { ChatMessage } from "@/lib/types";

function extractTextFromAppend(message: AppendMessage): string {
  return message.content
    .filter((p): p is { type: "text"; text: string } => p.type === "text")
    .map((p) => p.text)
    .join("\n")
    .trim();
}

export function useQaRuntime() {
  const activeSession = useChatStore((s) => s.activeSession);
  const isRunning = useChatStore((s) => s.isRunning);
  const streamingText = useChatStore((s) => s.streamingText);
  const modelName = useChatStore((s) => s.modelConfig.modelName);
  const sendQuestion = useChatStore((s) => s.sendQuestion);
  const retryLastTurn = useChatStore((s) => s.retryLastTurn);
  const stop = useChatStore((s) => s.stop);

  const messages = useMemo<ChatMessage[]>(() => {
    const base = activeSession?.messages ?? [];
    if (!isRunning) return base;
    return [
      ...base,
      {
        id: "streaming-assistant",
        role: "model",
        content: streamingText,
        timestamp: "",
        modelName,
        degraded: false,
      },
    ];
  }, [activeSession?.messages, isRunning, streamingText, modelName]);

  const convertMessage = useMemo(
    () =>
      (msg: ChatMessage, idx: number): ThreadMessageLike => ({
        id: msg.id || `msg-${idx}`,
        role: msg.role === "model" ? "assistant" : "user",
        content: [{ type: "text", text: msg.content || "" }],
        createdAt: parseBackendDate(msg.timestamp),
        metadata: {
          custom: {
            degraded: Boolean(msg.degraded),
            modelName: msg.modelName || modelName,
            timestamp: msg.timestamp || "",
            skillId: msg.skillId || "",
            isStreaming: msg.id === "streaming-assistant",
          },
        },
      }),
    [modelName]
  );

  return useExternalStoreRuntime<ChatMessage>({
    messages,
    isRunning,
    convertMessage,
    onNew: async (message) => {
      const text = extractTextFromAppend(message);
      if (text) {
        await sendQuestion(text, false);
      }
    },
    onEdit: async (message) => {
      const text = extractTextFromAppend(message);
      if (text) {
        await sendQuestion(text, true);
      }
    },
    onReload: async () => {
      await retryLastTurn();
    },
    onCancel: async () => {
      stop();
    },
  });
}
