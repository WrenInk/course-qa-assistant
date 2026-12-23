import {
  IS_DEMO_MODE,
  demoApi,
  demoStreamAsk,
} from "./demo-data";
import type {
  ApiResult,
  ChatMessage,
  ConsoleResponse,
  ExportResult,
  MetaData,
  ModelConfig,
  QaSession,
  TestConnectionData,
} from "./types";

async function requestJson<T>(url: string, init?: RequestInit): Promise<ApiResult<T>> {
  const res = await fetch(url, init);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  return (await res.json()) as ApiResult<T>;
}

export const api = {
  getMeta(): Promise<ApiResult<MetaData>> {
    if (IS_DEMO_MODE) return demoApi.getMeta();
    return requestJson<MetaData>("/api/qa/meta");
  },

  testConnection(config: ModelConfig): Promise<ApiResult<TestConnectionData>> {
    if (IS_DEMO_MODE) return demoApi.testConnection(config);
    return requestJson<TestConnectionData>("/api/qa/test", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(config),
    });
  },

  listSessions(): Promise<ApiResult<QaSession[]>> {
    if (IS_DEMO_MODE) return demoApi.listSessions();
    return requestJson<QaSession[]>("/api/qa/sessions");
  },

  getSession(sessionId: string): Promise<ApiResult<QaSession>> {
    if (IS_DEMO_MODE) return demoApi.getSession(sessionId);
    return requestJson<QaSession>(`/api/qa/sessions/${encodeURIComponent(sessionId)}`);
  },

  createSession(title: string, skillId: string): Promise<ApiResult<QaSession>> {
    if (IS_DEMO_MODE) return demoApi.createSession(title, skillId);
    return requestJson<QaSession>("/api/qa/sessions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, skillId }),
    });
  },

  renameSession(sessionId: string, title: string): Promise<ApiResult<QaSession>> {
    if (IS_DEMO_MODE) return demoApi.renameSession(sessionId, title);
    return requestJson<QaSession>(`/api/qa/sessions/${encodeURIComponent(sessionId)}/rename`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title }),
    });
  },

  deleteSession(sessionId: string): Promise<ApiResult<void>> {
    if (IS_DEMO_MODE) return demoApi.deleteSession(sessionId);
    return requestJson<void>(`/api/qa/sessions/${encodeURIComponent(sessionId)}`, {
      method: "DELETE",
    });
  },

  exportSession(sessionId: string): Promise<ApiResult<ExportResult>> {
    if (IS_DEMO_MODE) return demoApi.exportSession(sessionId);
    return requestJson<ExportResult>(`/api/qa/sessions/${encodeURIComponent(sessionId)}/export`, {
      method: "POST",
    });
  },

  getDownloadUrl(sessionId: string): string {
    return `/api/qa/sessions/${encodeURIComponent(sessionId)}/download`;
  },

  execConsole(payload: {
    command: string;
    sessionId: string | null;
    skillId: string;
    modelConfig: ModelConfig;
  }): Promise<ApiResult<ConsoleResponse>> {
    if (IS_DEMO_MODE) return demoApi.execConsole(payload);
    return requestJson<ConsoleResponse>("/api/qa/console/exec", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  },
};

export interface StreamCallbacks {
  onMeta?: (data: { sessionId: string; sessionTitle: string }) => void;
  onChunk?: (content: string) => void;
  onDone?: (data: {
    modelMessage: ChatMessage;
    sessionId: string;
    sessionTitle: string;
  }) => void;
  onDegraded?: (data: { modelMessage: ChatMessage; reason?: string }) => void;
  onValidationError?: (message: string) => void;
}

export function parseSseFrame(frame: string): { event: string; data: Record<string, unknown> } | null {
  const lines = frame.split(/\r?\n/);
  let eventName = "message";
  const dataLines: string[] = [];
  for (const line of lines) {
    if (line.startsWith("event:")) {
      eventName = line.slice(6).trim();
    } else if (line.startsWith("data:")) {
      dataLines.push(line.slice(5).trim());
    }
  }
  if (dataLines.length === 0) return null;
  try {
    return { event: eventName, data: JSON.parse(dataLines.join("\n")) as Record<string, unknown> };
  } catch {
    return null;
  }
}

export async function streamAsk(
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
  if (IS_DEMO_MODE) {
    return demoStreamAsk(payload, signal, callbacks);
  }

  const response = await fetch("/api/qa/ask/stream", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal,
    body: JSON.stringify(payload),
  });

  if (!response.ok || !response.body) {
    throw new Error(`HTTP ${response.status}`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder("utf-8");
  let buffer = "";
  let receivedTerminalEvent = false;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const frames = buffer.split(/\r?\n\r?\n/);
    buffer = frames.pop() || "";

    for (const frame of frames) {
      const parsed = parseSseFrame(frame);
      if (!parsed) continue;

      if (parsed.event === "meta") {
        callbacks.onMeta?.(parsed.data as { sessionId: string; sessionTitle: string });
      } else if (parsed.event === "chunk") {
        callbacks.onChunk?.((parsed.data.content as string) || "");
      } else if (parsed.event === "done") {
        receivedTerminalEvent = true;
        callbacks.onDone?.(
          parsed.data as {
            modelMessage: ChatMessage;
            sessionId: string;
            sessionTitle: string;
          }
        );
      } else if (parsed.event === "degraded") {
        receivedTerminalEvent = true;
        callbacks.onDegraded?.(
          parsed.data as { modelMessage: ChatMessage; reason?: string }
        );
      } else if (parsed.event === "validation_error") {
        receivedTerminalEvent = true;
        callbacks.onValidationError?.(
          (parsed.data.message as string) || "输入校验未通过"
        );
      }
    }
  }

  return { receivedTerminalEvent };
}
