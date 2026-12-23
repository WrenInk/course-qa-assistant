import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { useChatStore } from "@/store/chat-store";

interface ConsoleLine {
  id: number;
  text: string;
  kind: "sys" | "cmd" | "normal" | "degraded";
}

export function ConsoleDialog() {
  const open = useChatStore((s) => s.consoleOpen);
  const setOpen = useChatStore((s) => s.setConsoleOpen);
  const activeSessionId = useChatStore((s) => s.activeSessionId);
  const activeSkillId = useChatStore((s) => s.activeSkillId);
  const modelConfig = useChatStore((s) => s.modelConfig);
  const saveModelConfig = useChatStore((s) => s.saveModelConfig);
  const setSkill = useChatStore((s) => s.setSkill);
  const loadSessions = useChatStore((s) => s.loadSessions);

  const [lines, setLines] = useState<ConsoleLine[]>([
    {
      id: 1,
      text: "欢迎使用【智能课程知识点答疑助手】内置 Web 控制台。输入 help 查看菜单指令，或直接输入课程问题。",
      kind: "sys",
    },
  ]);
  const [input, setInput] = useState("");
  const [running, setRunning] = useState(false);
  const [history, setHistory] = useState<string[]>([]);
  const [histIdx, setHistIdx] = useState(-1);

  const outputRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const lineIdRef = useRef(2);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [open]);

  useEffect(() => {
    if (outputRef.current) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight;
    }
  }, [lines]);

  const appendLine = (text: string, kind: ConsoleLine["kind"]) => {
    setLines((prev) => [...prev, { id: lineIdRef.current++, text, kind }]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cmd = input.trim();
    if (!cmd || running) return;

    setInput("");
    setHistory((prev) => [cmd, ...prev.slice(0, 49)]);
    setHistIdx(-1);
    appendLine(`qa> ${cmd}`, "cmd");

    saveModelConfig(modelConfig, false);
    setRunning(true);
    try {
      const res = await api.execConsole({
        command: cmd,
        sessionId: activeSessionId,
        skillId: activeSkillId,
        modelConfig,
      });

      if (res.success && res.data) {
        const d = res.data;
        if (d.clearScreen) {
          setLines([]);
        } else if (d.output) {
          appendLine(d.output, d.degraded ? "degraded" : "normal");
        }
        if (d.exportedPath) {
          toast.success(`终端导出成功！路径：${d.exportedPath}`, {
            duration: 4800,
          });
        }
        if (d.skillId && d.skillId !== activeSkillId) {
          setSkill(d.skillId, true);
        }
        if (d.syncUi) {
          if (d.sessionId) {
            useChatStore.setState({ activeSessionId: d.sessionId });
          }
          await loadSessions();
        }
      } else {
        appendLine(res.message || "执行失败", "degraded");
      }
    } catch {
      appendLine("终端执行失败：无法连接后端服务", "degraded");
    } finally {
      setRunning(false);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowUp") {
      if (history.length === 0) return;
      e.preventDefault();
      const next = Math.min(histIdx + 1, history.length - 1);
      setHistIdx(next);
      setInput(history[next]);
    } else if (e.key === "ArrowDown") {
      if (histIdx <= 0) {
        setHistIdx(-1);
        setInput("");
        return;
      }
      e.preventDefault();
      const next = histIdx - 1;
      setHistIdx(next);
      setInput(history[next]);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-[760px] overflow-hidden border-[#30363d] bg-[#0d1117] p-0 text-[#e6edf3]">
        {/* macOS-style terminal header */}
        <DialogHeader className="flex flex-row items-center justify-between border-b border-[#30363d] bg-[#161b22] px-4 py-2.5 space-y-0">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5" aria-hidden="true">
              <span className="h-3 w-3 rounded-full bg-[#ff5f56]" />
              <span className="h-3 w-3 rounded-full bg-[#ffbd2e]" />
              <span className="h-3 w-3 rounded-full bg-[#27c93f]" />
            </div>
            <DialogTitle className="font-mono text-xs font-medium text-[#c9d1d9]">
              课程答疑助手 · Web 控制台终端
            </DialogTitle>
          </div>
        </DialogHeader>

        {/* Output area */}
        <div
          ref={outputRef}
          className="h-[380px] overflow-y-auto px-4 py-3 font-mono text-[13px] leading-relaxed whitespace-pre-wrap"
        >
          {lines.map((line) => (
            <div
              key={line.id}
              className={cn(
                "mb-1.5 break-words",
                line.kind === "sys" && "text-[#79c0ff]",
                line.kind === "cmd" && "font-semibold text-[#7ee787]",
                line.kind === "degraded" && "text-[#ffa657]",
                line.kind === "normal" && "text-[#e6edf3]"
              )}
            >
              {line.text}
            </div>
          ))}
        </div>

        {/* Input bar */}
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2 border-t border-[#30363d] bg-[#161b22] px-4 py-2.5 font-mono text-sm"
        >
          <span className="shrink-0 font-semibold text-[#7ee787]">qa&gt;</span>
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={running}
            placeholder="输入课程问题，或输入 help / skills / new / export / test / clear ..."
            autoComplete="off"
            className="flex-1 bg-transparent text-[13px] text-[#e6edf3] placeholder:text-[#8b949e] outline-none"
          />
          <button
            type="submit"
            disabled={running}
            className="rounded-md bg-[#238636] px-3 py-1 text-xs font-medium text-white transition-colors hover:bg-[#2ea043] disabled:opacity-50 cursor-pointer"
          >
            {running ? "执行中..." : "执行"}
          </button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
