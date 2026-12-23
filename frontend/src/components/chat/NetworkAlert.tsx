import { AlertTriangle, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useChatStore } from "@/store/chat-store";

export function NetworkAlert() {
  const networkAlert = useChatStore((s) => s.networkAlert);
  const dismissNetworkAlert = useChatStore((s) => s.dismissNetworkAlert);
  const setSettingsOpen = useChatStore((s) => s.setSettingsOpen);

  if (!networkAlert) return null;

  return (
    <div
      role="alert"
      className="mx-auto mt-3 w-full max-w-3xl px-4"
    >
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-sm backdrop-blur-md">
        <div className="flex min-w-0 items-center gap-2.5">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <div className="min-w-0">
            <div className="font-medium text-amber-900 dark:text-amber-200">
              模型服务连接异常
            </div>
            <div className="truncate text-xs text-amber-800/80 dark:text-amber-300/80">
              {networkAlert}
            </div>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <Button
            size="sm"
            variant="outline"
            onClick={() => setSettingsOpen(true)}
            className="h-7 rounded-lg border-amber-500/40 bg-background/80 px-2.5 text-xs hover:bg-amber-500/15"
          >
            检查配置
          </Button>
          <Button
            size="icon"
            variant="ghost"
            onClick={dismissNetworkAlert}
            aria-label="关闭提示"
            className="h-7 w-7 rounded-lg text-amber-700 hover:bg-amber-500/15 dark:text-amber-300"
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
