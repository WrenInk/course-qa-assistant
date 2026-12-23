import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useChatStore } from "@/store/chat-store";

export function RenameDialog() {
  const target = useChatStore((s) => s.renameTarget);
  const setTarget = useChatStore((s) => s.setRenameTarget);
  const maxTitleLength = useChatStore((s) => s.maxTitleLength);
  const renameSession = useChatStore((s) => s.renameSession);

  const [title, setTitle] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (target) {
      setTitle(target.title || "");
      setError(null);
    }
  }, [target]);

  const handleConfirm = async () => {
    if (!target) return;
    const trimmed = title.trim();
    if (!trimmed) {
      setError("会话名称不能为空");
      return;
    }
    if (trimmed.length > maxTitleLength) {
      setError(`名称不能超过 ${maxTitleLength} 个字符`);
      return;
    }
    setSubmitting(true);
    try {
      const ok = await renameSession(target.id, trimmed);
      if (ok) setTarget(null);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={Boolean(target)} onOpenChange={(v) => !v && setTarget(null)}>
      <DialogContent className="sm:max-w-[400px]">
        <DialogHeader>
          <DialogTitle>重命名会话</DialogTitle>
        </DialogHeader>
        <div className="space-y-2 py-2">
          <Input
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (error) setError(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleConfirm();
              }
            }}
            placeholder="请输入新的会话名称"
            autoFocus
          />
          {error && <p className="text-xs text-destructive">{error}</p>}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setTarget(null)}>
            取消
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={submitting}
            className="bg-ink border-0 text-surface hover:opacity-90"
          >
            确认重命名
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
