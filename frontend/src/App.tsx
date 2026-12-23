import { useEffect } from "react";
import { AssistantRuntimeProvider } from "@assistant-ui/react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";
import { SessionPanel } from "@/components/layout/SessionPanel";
import { ChatHeader } from "@/components/layout/ChatHeader";
import { NetworkAlert } from "@/components/chat/NetworkAlert";
import { Thread } from "@/components/chat/Thread";
import { ModelSettingsDialog } from "@/components/dialogs/ModelSettingsDialog";
import { RenameDialog } from "@/components/dialogs/RenameDialog";
import { DeleteDialog } from "@/components/dialogs/DeleteDialog";
import { ConsoleDialog } from "@/components/dialogs/ConsoleDialog";
import { useQaRuntime } from "@/runtime/useQaRuntime";
import { applyThemeToDom, useChatStore } from "@/store/chat-store";

export function App() {
  const runtime = useQaRuntime();
  const theme = useChatStore((s) => s.theme);

  useEffect(() => {
    useChatStore.getState().init();
  }, []);

  useEffect(() => {
    applyThemeToDom(theme);
    if (theme !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const listener = () => applyThemeToDom("system");
    mq.addEventListener("change", listener);
    return () => mq.removeEventListener("change", listener);
  }, [theme]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k" && !e.shiftKey) ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === "o")
      ) {
        e.preventDefault();
        useChatStore.getState().createSession();
      } else if (e.key === "Escape" && useChatStore.getState().isRunning) {
        useChatStore.getState().stop();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <TooltipProvider delayDuration={250}>
      <div className="flex h-screen w-screen overflow-hidden bg-surface text-ink">
        <SessionPanel />

        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <ChatHeader />
          <NetworkAlert />
          <main className="flex min-h-0 flex-1 overflow-hidden">
            <AssistantRuntimeProvider runtime={runtime}>
              <Thread />
            </AssistantRuntimeProvider>
          </main>
        </div>

        <ModelSettingsDialog />
        <RenameDialog />
        <DeleteDialog />
        <ConsoleDialog />
        <Toaster position="top-center" richColors />
      </div>
    </TooltipProvider>
  );
}

export default App;
