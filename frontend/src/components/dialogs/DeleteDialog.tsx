import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useChatStore } from "@/store/chat-store";

export function DeleteDialog() {
  const target = useChatStore((s) => s.deleteTarget);
  const setTarget = useChatStore((s) => s.setDeleteTarget);
  const deleteSession = useChatStore((s) => s.deleteSession);

  const handleConfirm = async () => {
    if (!target) return;
    await deleteSession(target.id);
    setTarget(null);
  };

  return (
    <AlertDialog open={Boolean(target)} onOpenChange={(v) => !v && setTarget(null)}>
      <AlertDialogContent className="sm:max-w-[400px]">
        <AlertDialogHeader>
          <AlertDialogTitle>删除会话</AlertDialogTitle>
          <AlertDialogDescription>
            确定要删除会话“{target?.title || "新对话"}”及其本地记录吗？删除后不可恢复。
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>取消</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleConfirm}
            className="bg-destructive text-white hover:bg-destructive/90"
          >
            确认删除
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
