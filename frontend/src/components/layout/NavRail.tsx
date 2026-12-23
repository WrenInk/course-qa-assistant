import { MessageSquare, Settings, Terminal } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { cn } from "@/lib/utils";
import { useChatStore } from "@/store/chat-store";

export function NavRail() {
  const connectionStatus = useChatStore((s) => s.connectionStatus);
  const modelName = useChatStore((s) => s.modelConfig.modelName);
  const consoleOpen = useChatStore((s) => s.consoleOpen);
  const settingsOpen = useChatStore((s) => s.settingsOpen);
  const setConsoleOpen = useChatStore((s) => s.setConsoleOpen);
  const setSettingsOpen = useChatStore((s) => s.setSettingsOpen);

  const statusColor =
    connectionStatus === "ok"
      ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]"
      : connectionStatus === "err"
        ? "bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.6)]"
        : "bg-slate-400";

  const statusLabel =
    connectionStatus === "ok"
      ? "已连接"
      : connectionStatus === "err"
        ? "连接异常"
        : "未测试";

  return (
    <nav
      aria-label="主导航"
      className="glass-panel hidden sm:flex h-full w-16 shrink-0 flex-col items-center justify-between border-r py-3.5 z-20"
    >
      {/* Top: Brand Logo */}
      <div className="flex flex-col items-center gap-4">
        <Tooltip>
          <TooltipTrigger asChild>
            <div
              className="bg-brand-gradient flex h-10 w-10 items-center justify-center rounded-xl text-sm font-bold text-white shadow-soft select-none"
              aria-label="智能课程知识点答疑助手"
            >
              QA
            </div>
          </TooltipTrigger>
          <TooltipContent side="right">智能课程知识点答疑助手</TooltipContent>
        </Tooltip>

        <div className="flex flex-col items-center gap-2 pt-2">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                aria-label="课程答疑对话"
                className={cn(
                  "h-10 w-10 rounded-[10px] transition-all",
                  !consoleOpen && !settingsOpen
                    ? "bg-accent text-accent-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
                onClick={() => {
                  setConsoleOpen(false);
                  setSettingsOpen(false);
                }}
              >
                <MessageSquare className="h-5 w-5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="right">对话</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                aria-label="打开终端面板"
                className={cn(
                  "h-10 w-10 rounded-[10px] transition-all",
                  consoleOpen
                    ? "bg-accent text-accent-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
                onClick={() => setConsoleOpen(true)}
              >
                <Terminal className="h-5 w-5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="right">Web 控制台终端</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                aria-label="打开模型设置"
                className={cn(
                  "h-10 w-10 rounded-[10px] transition-all",
                  settingsOpen
                    ? "bg-accent text-accent-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
                onClick={() => setSettingsOpen(true)}
              >
                <Settings className="h-5 w-5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="right">模型接入配置</TooltipContent>
          </Tooltip>
        </div>
      </div>

      {/* Bottom: Connection status + Theme toggle */}
      <div className="flex flex-col items-center gap-3">
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label={`模型状态：${statusLabel}，当前模型 ${modelName || "未配置"}`}
              className="flex h-9 w-9 items-center justify-center rounded-[10px] hover:bg-accent/60 transition-colors cursor-pointer"
            >
              <span className={cn("h-2.5 w-2.5 rounded-full transition-all", statusColor)} />
            </button>
          </TooltipTrigger>
          <TooltipContent side="right">
            <div className="text-xs">
              <div className="font-medium">当前模型：{modelName || "未配置"}</div>
              <div className="text-muted-foreground">状态：{statusLabel}（点击配置）</div>
            </div>
          </TooltipContent>
        </Tooltip>

        <ThemeToggle />
      </div>
    </nav>
  );
}
