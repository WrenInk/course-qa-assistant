import { useMemo } from "react";
import {
  Download,
  FileText,
  MoreHorizontal,
  PanelLeftClose,
  Pencil,
  Search,
  Settings,
  SquarePen,
  Terminal,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { BrandMark } from "@/components/layout/BrandMark";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { cn, groupSessionsByDate } from "@/lib/utils";
import { useChatStore } from "@/store/chat-store";

export function SessionListContent({ onClose }: { onClose?: () => void }) {
  const sessions = useChatStore((s) => s.sessions);
  const activeSessionId = useChatStore((s) => s.activeSessionId);
  const sessionSearch = useChatStore((s) => s.sessionSearch);
  const setSessionSearch = useChatStore((s) => s.setSessionSearch);
  const createSession = useChatStore((s) => s.createSession);
  const selectSession = useChatStore((s) => s.selectSession);
  const setRenameTarget = useChatStore((s) => s.setRenameTarget);
  const setDeleteTarget = useChatStore((s) => s.setDeleteTarget);
  const exportSession = useChatStore((s) => s.exportSession);
  const downloadSession = useChatStore((s) => s.downloadSession);
  const setConsoleOpen = useChatStore((s) => s.setConsoleOpen);
  const setSettingsOpen = useChatStore((s) => s.setSettingsOpen);
  const toggleSidebar = useChatStore((s) => s.toggleSidebar);
  const modelName = useChatStore((s) => s.modelConfig.modelName);
  const temperature = useChatStore((s) => s.modelConfig.temperature);
  const connectionStatus = useChatStore((s) => s.connectionStatus);

  const filtered = useMemo(() => {
    const q = sessionSearch.trim().toLowerCase();
    if (!q) return sessions;
    return sessions.filter((s) =>
      (s.title || "新对话").toLowerCase().includes(q)
    );
  }, [sessions, sessionSearch]);

  const groups = useMemo(() => groupSessionsByDate(filtered), [filtered]);

  const statusDot =
    connectionStatus === "ok"
      ? "bg-emerald-500"
      : connectionStatus === "err"
        ? "bg-red-500"
        : "bg-amber-500";

  return (
    <div className="flex h-full w-[264px] flex-col overflow-hidden bg-surface-sidebar">
      {/* Top Brand Bar */}
      <div className="flex h-14 shrink-0 items-center justify-between px-3">
        <div className="flex items-center gap-2 pl-1">
          <BrandMark className="h-7 w-7" />
          <span className="text-[15px] font-semibold tracking-tight text-ink">
            Course QA
          </span>
        </div>
        <button
          type="button"
          onClick={() => (onClose ? onClose() : toggleSidebar())}
          className="rounded-lg p-2 text-ink-muted transition hover:bg-surface-hover hover:text-ink cursor-pointer"
          title="收起侧边栏"
          aria-label="收起侧边栏"
        >
          <PanelLeftClose className="h-[18px] w-[18px]" />
        </button>
      </div>

      {/* Primary Nav */}
      <nav className="space-y-0.5 px-2 pb-2" aria-label="主导航">
        <button
          type="button"
          onClick={() => {
            createSession();
            onClose?.();
          }}
          className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-sm font-medium text-ink transition hover:bg-surface-hover cursor-pointer"
        >
          <SquarePen className="h-[18px] w-[18px] text-ink-muted" />
          <span>新对话</span>
          <kbd className="ml-auto hidden rounded border border-hairline bg-surface px-1.5 font-sans text-[10px] text-ink-faint lg:inline">
            Ctrl K
          </kbd>
        </button>

        <button
          type="button"
          onClick={() => {
            setConsoleOpen(true);
            onClose?.();
          }}
          className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-sm text-ink transition hover:bg-surface-hover cursor-pointer"
        >
          <Terminal className="h-[18px] w-[18px] text-ink-muted" />
          <span>Web 控制台终端</span>
        </button>
      </nav>

      {/* Compact Search */}
      <div className="px-2.5 pb-2">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-ink-faint" />
          <input
            id="sessionSearchInput"
            type="text"
            value={sessionSearch}
            onChange={(e) => setSessionSearch(e.target.value)}
            placeholder="搜索历史会话..."
            aria-label="搜索历史会话"
            className="h-8 w-full rounded-lg border border-hairline/80 bg-surface pl-8 pr-2.5 text-xs text-ink placeholder:text-ink-faint outline-none transition focus:border-ink/25"
          />
        </div>
      </div>

      {/* Date-grouped History List */}
      <div className="flex-1 overflow-y-auto px-2 pb-3">
        {groups.length === 0 ? (
          <div className="px-3 py-10 text-center text-xs leading-relaxed text-ink-faint whitespace-pre-line">
            {sessionSearch
              ? "没有匹配的会话"
              : "暂无历史对话\n点击上方「新对话」开始"}
          </div>
        ) : (
          groups.map((group) => (
            <div key={group.key} className="mt-3 first:mt-1">
              <div className="px-2.5 pb-1 text-xs font-medium text-ink-faint">
                {group.label}
              </div>
              <div className="space-y-0.5">
                {group.items.map((session) => {
                  const isActive = session.id === activeSessionId;
                  return (
                    <div
                      key={session.id}
                      className={cn(
                        "group relative flex items-center rounded-lg transition",
                        isActive
                          ? "bg-surface-active"
                          : "hover:bg-surface-hover"
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          selectSession(session.id);
                          onClose?.();
                        }}
                        title={session.title || "新对话"}
                        className={cn(
                          "min-w-0 flex-1 truncate px-2.5 py-2 text-left text-sm cursor-pointer",
                          isActive ? "font-medium text-ink" : "text-ink/85"
                        )}
                      >
                        {session.title || "新对话"}
                      </button>

                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label="会话操作菜单"
                            onClick={(e) => e.stopPropagation()}
                            className={cn(
                              "mr-1 h-7 w-7 shrink-0 rounded-md text-ink-faint transition hover:bg-surface hover:text-ink",
                              isActive
                                ? "opacity-100"
                                : "opacity-0 group-hover:opacity-100 focus:opacity-100 data-[state=open]:opacity-100"
                            )}
                          >
                            <MoreHorizontal className="h-3.5 w-3.5" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent
                          align="end"
                          className="w-44"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <DropdownMenuItem
                            onClick={() => setRenameTarget(session)}
                          >
                            <Pencil className="mr-2 h-3.5 w-3.5" />
                            <span>重命名</span>
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => exportSession(session.id)}
                          >
                            <FileText className="mr-2 h-3.5 w-3.5" />
                            <span>导出（txt）</span>
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => downloadSession(session.id)}
                          >
                            <Download className="mr-2 h-3.5 w-3.5" />
                            <span>下载 TXT</span>
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={() => setDeleteTarget(session)}
                            className="text-destructive focus:text-destructive"
                          >
                            <Trash2 className="mr-2 h-3.5 w-3.5" />
                            <span>删除会话</span>
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Bottom Sticky Model Settings Card + Theme Toggle */}
      <div className="flex items-center gap-1 border-t border-hairline/70 p-2">
        <button
          type="button"
          onClick={() => {
            setSettingsOpen(true);
            onClose?.();
          }}
          className="group flex min-w-0 flex-1 items-center gap-2.5 rounded-xl px-2 py-2 text-left transition hover:bg-surface-hover cursor-pointer"
          title="点击配置对话大模型与接口参数（支持 Ollama 与云端 API）"
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ink font-serif text-sm font-semibold text-surface">
            Q
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-medium text-ink">
              模型与接口设置
            </div>
            <div className="flex items-center gap-1.5 truncate text-xs text-ink-faint">
              <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", statusDot)} />
              <span className="truncate">{modelName || "未配置模型"}</span>
              <span className="text-hairline">|</span>
              <span className="shrink-0 font-mono">T={temperature.toFixed(1)}</span>
            </div>
          </div>
          <Settings className="h-4 w-4 shrink-0 text-ink-faint transition group-hover:rotate-45 group-hover:text-ink" />
        </button>

        <ThemeToggle />
      </div>
    </div>
  );
}

export function SessionPanel() {
  const sidebarCollapsed = useChatStore((s) => s.sidebarCollapsed);
  const mobileSheetOpen = useChatStore((s) => s.mobileSheetOpen);
  const setMobileSheetOpen = useChatStore((s) => s.setMobileSheetOpen);

  return (
    <>
      {/* Desktop collapsible sidebar (>= 768px) */}
      <aside
        aria-label="历史会话侧边栏"
        className={cn(
          "hidden md:flex h-full shrink-0 flex-col overflow-hidden bg-surface-sidebar transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
          sidebarCollapsed
            ? "w-0 border-r-0"
            : "w-[264px] border-r border-hairline/70"
        )}
      >
        <SessionListContent />
      </aside>

      {/* Mobile Sheet (< 768px) */}
      <Sheet open={mobileSheetOpen} onOpenChange={setMobileSheetOpen}>
        <SheetContent
          side="left"
          className="w-[264px] p-0 bg-surface-sidebar border-r border-hairline/70"
        >
          <SheetHeader className="sr-only">
            <SheetTitle>历史会话</SheetTitle>
          </SheetHeader>
          <SessionListContent onClose={() => setMobileSheetOpen(false)} />
        </SheetContent>
      </Sheet>
    </>
  );
}
