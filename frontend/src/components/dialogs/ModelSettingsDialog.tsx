import { useEffect, useState } from "react";
import { Eye, EyeOff, HelpCircle, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { useChatStore } from "@/store/chat-store";
import type { ModelConfig } from "@/lib/types";

interface PresetItem {
  id: string;
  name: string;
  desc: string;
  baseUrl: string;
  modelName: string;
  clearKey?: boolean;
}

const PRESETS: PresetItem[] = [
  {
    id: "ollama",
    name: "本地 Ollama",
    desc: "本地免费推理",
    baseUrl: "http://localhost:11434",
    modelName: "qwen2.5:3b",
    clearKey: true,
  },
  {
    id: "deepseek",
    name: "DeepSeek",
    desc: "高性价比云端",
    baseUrl: "https://api.deepseek.com/v1",
    modelName: "deepseek-chat",
  },
  {
    id: "qwen",
    name: "通义千问",
    desc: "阿里云百炼兼容",
    baseUrl: "https://dashscope.aliyuncs.com/compatible-mode/v1",
    modelName: "qwen-plus",
  },
  {
    id: "openai",
    name: "OpenAI",
    desc: "GPT 系列接口",
    baseUrl: "https://api.openai.com/v1",
    modelName: "gpt-4o-mini",
  },
];

export function ModelSettingsDialog() {
  const open = useChatStore((s) => s.settingsOpen);
  const setOpen = useChatStore((s) => s.setSettingsOpen);
  const modelConfig = useChatStore((s) => s.modelConfig);
  const saveModelConfig = useChatStore((s) => s.saveModelConfig);
  const testConnection = useChatStore((s) => s.testConnection);
  const connectionStatus = useChatStore((s) => s.connectionStatus);
  const connectionMessage = useChatStore((s) => s.connectionMessage);

  const [draft, setDraft] = useState<ModelConfig>(modelConfig);
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    if (open) {
      setDraft(modelConfig);
    }
  }, [open, modelConfig]);

  const applyPreset = (preset: PresetItem) => {
    setDraft((prev) => ({
      ...prev,
      baseUrl: preset.baseUrl,
      modelName: preset.modelName,
      apiKey: preset.clearKey ? "" : prev.apiKey,
    }));
    toast.info(`已填充 ${preset.name} 预设，请核对后点击“保存”或“测试连接”`);
  };

  const handleSave = () => {
    if (saveModelConfig(draft, true)) {
      setOpen(false);
    }
  };

  const handleTest = async () => {
    setTesting(true);
    try {
      await testConnection(draft);
    } finally {
      setTesting(false);
    }
  };

  const statusColor =
    connectionStatus === "ok"
      ? "text-emerald-600 dark:text-emerald-400"
      : connectionStatus === "err"
        ? "text-destructive"
        : "text-muted-foreground";

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-[560px] rounded-3xl border-hairline bg-card shadow-pop">
        <DialogHeader>
          <DialogTitle>模型接入配置</DialogTitle>
          <DialogDescription>
            支持本地 Ollama 与云端 OpenAI 兼容协议，配置仅保存在本地浏览器。
          </DialogDescription>
        </DialogHeader>

        {/* Provider Presets */}
        <div className="space-y-2">
          <Label className="text-xs text-muted-foreground">快速填充服务商预设</Label>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {PRESETS.map((p) => {
              const isSelected = draft.baseUrl.trim() === p.baseUrl;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => applyPreset(p)}
                  className={cn(
                    "flex flex-col items-start rounded-xl border p-2.5 text-left transition-all cursor-pointer",
                    isSelected
                      ? "border-primary bg-accent/80 shadow-xs"
                      : "border-border bg-background/60 hover:border-primary/40 hover:bg-accent/40"
                  )}
                >
                  <span className="text-xs font-semibold text-foreground">{p.name}</span>
                  <span className="mt-0.5 text-[11px] text-muted-foreground">{p.desc}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Form fields */}
        <div className="space-y-4 py-1">
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5">
              <Label htmlFor="cfgBaseUrl">Base URL</Label>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    aria-label="Base URL 格式说明"
                    className="text-muted-foreground hover:text-foreground"
                  >
                    <HelpCircle className="h-3.5 w-3.5" />
                  </button>
                </TooltipTrigger>
                <TooltipContent className="max-w-xs text-xs leading-relaxed">
                  填写 OpenAI 兼容接口地址：
                  <br />• 本地 Ollama：http://localhost:11434
                  <br />• DeepSeek：https://api.deepseek.com/v1
                  <br />• 通义千问：https://dashscope.aliyuncs.com/compatible-mode/v1
                </TooltipContent>
              </Tooltip>
            </div>
            <Input
              id="cfgBaseUrl"
              value={draft.baseUrl}
              onChange={(e) => setDraft({ ...draft, baseUrl: e.target.value })}
              placeholder="http://localhost:11434"
              autoComplete="off"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5">
              <Label htmlFor="cfgApiKey">API Key</Label>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    aria-label="API Key 说明"
                    className="text-muted-foreground hover:text-foreground"
                  >
                    <HelpCircle className="h-3.5 w-3.5" />
                  </button>
                </TooltipTrigger>
                <TooltipContent className="max-w-xs text-xs leading-relaxed">
                  模型服务鉴权密钥：
                  <br />• 本地 Ollama 无需密钥，可直接留空
                  <br />• 云端服务请填写平台颁发的 sk-... Key（仅保存在本地浏览器）
                </TooltipContent>
              </Tooltip>
            </div>
            <div className="relative">
              <Input
                id="cfgApiKey"
                type={showKey ? "text" : "password"}
                value={draft.apiKey}
                onChange={(e) => setDraft({ ...draft, apiKey: e.target.value })}
                placeholder="本地 Ollama 可留空"
                autoComplete="off"
                className="pr-10"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setShowKey((v) => !v)}
                aria-label={showKey ? "隐藏 API Key" : "显示 API Key"}
                className="absolute top-1/2 right-1 h-7 w-7 -translate-y-1/2 text-muted-foreground"
              >
                {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </Button>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5">
              <Label htmlFor="cfgModelName">Model Name</Label>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    aria-label="Model Name 说明"
                    className="text-muted-foreground hover:text-foreground"
                  >
                    <HelpCircle className="h-3.5 w-3.5" />
                  </button>
                </TooltipTrigger>
                <TooltipContent className="max-w-xs text-xs leading-relaxed">
                  填写要调用的模型名称：
                  <br />• Ollama 本地：qwen2.5:3b / qwen2.5:7b / llama3.1
                  <br />• 云端模型：deepseek-chat / qwen-plus / gpt-4o-mini
                </TooltipContent>
              </Tooltip>
            </div>
            <Input
              id="cfgModelName"
              value={draft.modelName}
              onChange={(e) => setDraft({ ...draft, modelName: e.target.value })}
              placeholder="qwen2.5:3b"
              autoComplete="off"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="cfgTemp">Temperature（采样温度）</Label>
              <span className="font-mono text-xs text-muted-foreground">
                {draft.temperature.toFixed(1)}
              </span>
            </div>
            <Slider
              id="cfgTemp"
              min={0}
              max={1.5}
              step={0.1}
              value={[draft.temperature]}
              onValueChange={([val]) =>
                setDraft({ ...draft, temperature: Number(val.toFixed(1)) })
              }
            />
            <div className="flex justify-between text-[11px] text-muted-foreground">
              <span>0.0 严谨确定</span>
              <span>0.3 推荐</span>
              <span>1.5 发散创意</span>
            </div>
          </div>
        </div>

        <DialogFooter className="flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <span className={cn("text-xs truncate max-w-[240px]", statusColor)}>
            {connectionMessage}
          </span>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={handleSave}>
              保存
            </Button>
            <Button
              onClick={handleTest}
              disabled={testing}
              className="bg-ink border-0 text-surface hover:opacity-90"
            >
              {testing && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
              {testing ? "测试中..." : "测试连接"}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
