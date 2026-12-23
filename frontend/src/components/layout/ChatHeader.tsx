import {
  PanelLeftOpen,
  Settings,
  Sparkles,
  SquarePen,
} from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { IS_DEMO_MODE } from "@/lib/demo-data";
import { useChatStore } from "@/store/chat-store";

export function ChatHeader() {
  const sidebarCollapsed = useChatStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useChatStore((s) => s.toggleSidebar);
  const setMobileSheetOpen = useChatStore((s) => s.setMobileSheetOpen);
  const createSession = useChatStore((s) => s.createSession);
  const activeSession = useChatStore((s) => s.activeSession);
  const skills = useChatStore((s) => s.skills);
  const activeSkillId = useChatStore((s) => s.activeSkillId);
  const modelName = useChatStore((s) => s.modelConfig.modelName);
  const connectionStatus = useChatStore((s) => s.connectionStatus);
  const setSettingsOpen = useChatStore((s) => s.setSettingsOpen);

  const activeSkill = skills.find((s) => s.id === activeSkillId);

  const dotClass =
    connectionStatus === "ok"
      ? "bg-emerald-500"
      : connectionStatus === "err"
        ? "bg-red-500"
        : "bg-amber-500";

  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-3 px-3 bg-surface">
      {/* Left: Sidebar toggle (when collapsed / mobile) + New Chat + Title */}
      <div className="flex min-w-0 items-center gap-1">
        {/* Mobile sidebar trigger */}
        <button
          type="button"
          onClick={() => setMobileSheetOpen(true)}
          className="md:hidden rounded-lg p-2 text-ink-muted transition hover:bg-surface-muted hover:text-ink cursor-pointer"
          title="展开侧边栏"
          aria-label="展开侧边栏"
        >
          <PanelLeftOpen className="h-[18px] w-[18px]" />
        </button>

        {/* Desktop sidebar trigger when collapsed */}
        {sidebarCollapsed && (
          <div className="hidden md:flex items-center gap-1">
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={toggleSidebar}
                  className="rounded-lg p-2 text-ink-muted transition hover:bg-surface-muted hover:text-ink cursor-pointer"
                  aria-label="展开侧边栏"
                >
                  <PanelLeftOpen className="h-[18px] w-[18px]" />
                </button>
              </TooltipTrigger>
              <TooltipContent>展开侧边栏</TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={() => createSession()}
                  className="rounded-lg p-2 text-ink-muted transition hover:bg-surface-muted hover:text-ink cursor-pointer"
                  aria-label="新对话"
                >
                  <SquarePen className="h-[18px] w-[18px]" />
                </button>
              </TooltipTrigger>
              <TooltipContent>新对话 (Ctrl+K)</TooltipContent>
            </Tooltip>
          </div>
        )}

        <span className="ml-1.5 truncate text-[15px] font-medium text-ink">
          {activeSession?.title || "Course QA"}
        </span>
      </div>

      {/* Right: Demo Badge + Active Skill Pill + Model Status Pill */}
      <div className="flex shrink-0 items-center gap-1.5">
        {IS_DEMO_MODE && (
          <span
            className="inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-300"
            title="离线演示站：已打包 3 组完整课程答疑流程，支持流式回放、公式与代码高亮及控制台体验"
          >
            离线演示 · 3 流程已打包
          </span>
        )}
        {activeSkill && (
          <div
            className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-terracotta-soft px-3 py-1.5 text-xs font-medium text-terracotta"
            title={`当前答疑模式：${activeSkill.name} — ${activeSkill.description}`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>{activeSkill.name}</span>
          </div>
        )}

        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="修改模型接入配置"
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs text-ink-muted transition hover:bg-surface-muted hover:text-ink cursor-pointer"
            >
              <span className={cn("h-2 w-2 rounded-full", dotClass)} />
              <span className="max-w-[120px] sm:max-w-[160px] truncate">
                {modelName || "未配置模型"}
              </span>
              <Settings className="h-3.5 w-3.5 opacity-60 sm:hidden" />
            </button>
          </TooltipTrigger>
          <TooltipContent>点击配置模型服务与参数</TooltipContent>
        </Tooltip>
      </div>
    </header>
  );
}
