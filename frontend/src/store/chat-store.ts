import { create } from "zustand";
import { toast } from "sonner";
import { api, streamAsk } from "@/lib/api";
import { IS_DEMO_MODE, triggerDemoTxtDownload } from "@/lib/demo-data";
import { formatNow } from "@/lib/utils";
import type {
  ChatMessage,
  ConnectionStatus,
  ModelConfig,
  QaSession,
  SkillInfo,
  ThemeMode,
} from "@/lib/types";

const STORAGE_KEY_CONFIG = "qa_assistant_model_config_v1";
const STORAGE_KEY_ACTIVE_SESSION = "qa_assistant_active_session_v1";
const STORAGE_KEY_THEME = "qa_theme";
const STORAGE_KEY_SIDEBAR_COLLAPSED = "qa_sidebar_collapsed";

const DEFAULT_MODEL_CONFIG: ModelConfig = IS_DEMO_MODE
  ? {
      baseUrl: "https://demo.course-qa-assistant.local",
      apiKey: "",
      modelName: "deepseek-flash (Demo)",
      temperature: 0.3,
    }
  : {
      baseUrl: "http://localhost:11434",
      apiKey: "",
      modelName: "qwen2.5:3b",
      temperature: 0.3,
    };

function loadSavedModelConfig(): ModelConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_CONFIG);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ModelConfig>;
      return {
        baseUrl: parsed.baseUrl ?? DEFAULT_MODEL_CONFIG.baseUrl,
        apiKey: parsed.apiKey ?? "",
        modelName: parsed.modelName ?? DEFAULT_MODEL_CONFIG.modelName,
        temperature:
          typeof parsed.temperature === "number"
            ? parsed.temperature
            : DEFAULT_MODEL_CONFIG.temperature,
      };
    }
  } catch {
    // ignore corrupted storage
  }
  return { ...DEFAULT_MODEL_CONFIG };
}

function loadSavedTheme(): ThemeMode {
  const v = localStorage.getItem(STORAGE_KEY_THEME);
  if (v === "light" || v === "dark" || v === "system") return v;
  return "system";
}

function loadSavedSidebarCollapsed(): boolean {
  return localStorage.getItem(STORAGE_KEY_SIDEBAR_COLLAPSED) === "true";
}

export function applyThemeToDom(theme: ThemeMode) {
  const root = document.documentElement;
  const prefersDark =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches;
  const isDark = theme === "dark" || (theme === "system" && prefersDark);
  root.classList.toggle("dark", isDark);
}

interface ChatStoreState {
  skills: SkillInfo[];
  activeSkillId: string;
  maxQuestionLength: number;
  maxTitleLength: number;

  sessions: QaSession[];
  activeSessionId: string | null;
  activeSession: QaSession | null;
  sessionSearch: string;

  isRunning: boolean;
  streamingText: string;
  abortController: AbortController | null;
  validationHint: string | null;

  modelConfig: ModelConfig;
  connectionStatus: ConnectionStatus;
  connectionMessage: string;
  networkAlert: string | null;

  theme: ThemeMode;
  sidebarCollapsed: boolean;

  // Dialogs
  settingsOpen: boolean;
  consoleOpen: boolean;
  renameTarget: QaSession | null;
  deleteTarget: QaSession | null;
  mobileSheetOpen: boolean;

  // Actions
  init: () => Promise<void>;
  setTheme: (theme: ThemeMode) => void;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setSessionSearch: (q: string) => void;
  setValidationHint: (msg: string | null) => void;
  dismissNetworkAlert: () => void;

  setSettingsOpen: (open: boolean) => void;
  setConsoleOpen: (open: boolean) => void;
  setRenameTarget: (session: QaSession | null) => void;
  setDeleteTarget: (session: QaSession | null) => void;
  setMobileSheetOpen: (open: boolean) => void;

  setSkill: (skillId: string, silent?: boolean) => void;
  saveModelConfig: (cfg: ModelConfig, showSuccessToast?: boolean) => boolean;
  testConnection: (cfg?: ModelConfig) => Promise<boolean>;

  loadSessions: () => Promise<void>;
  selectSession: (sessionId: string) => Promise<void>;
  createSession: () => Promise<void>;
  renameSession: (sessionId: string, title: string) => Promise<boolean>;
  deleteSession: (sessionId: string) => Promise<boolean>;
  exportSession: (sessionId: string) => Promise<void>;
  downloadSession: (sessionId: string) => void;

  validateQuestionText: (text: string) => string | null;
  sendQuestion: (text: string, replaceLastTurn?: boolean) => Promise<void>;
  retryLastTurn: () => Promise<void>;
  stop: () => void;
}

export const useChatStore = create<ChatStoreState>((set, get) => ({
  skills: [],
  activeSkillId: "standard_qa",
  maxQuestionLength: 1000,
  maxTitleLength: 50,

  sessions: [],
  activeSessionId: null,
  activeSession: null,
  sessionSearch: "",

  isRunning: false,
  streamingText: "",
  abortController: null,
  validationHint: null,

  modelConfig: loadSavedModelConfig(),
  connectionStatus: IS_DEMO_MODE ? "ok" : "idle",
  connectionMessage: IS_DEMO_MODE
    ? "离线演示模式已就绪（已预置 3 组课程答疑流程）"
    : "未测试连接",
  networkAlert: null,

  theme: loadSavedTheme(),
  sidebarCollapsed: loadSavedSidebarCollapsed(),

  settingsOpen: false,
  consoleOpen: false,
  renameTarget: null,
  deleteTarget: null,
  mobileSheetOpen: false,

  init: async () => {
    applyThemeToDom(get().theme);
    try {
      const metaRes = await api.getMeta();
      if (metaRes.success && metaRes.data) {
        set({
          skills: metaRes.data.skills || [],
          activeSkillId: metaRes.data.defaultSkillId || "standard_qa",
          maxQuestionLength: metaRes.data.maxQuestionLength || 1000,
          maxTitleLength: metaRes.data.maxTitleLength || 50,
        });
      }
    } catch {
      toast.error("无法加载系统初始化信息，请检查后端服务是否启动");
    }
    await get().loadSessions();
  },

  setTheme: (theme) => {
    localStorage.setItem(STORAGE_KEY_THEME, theme);
    applyThemeToDom(theme);
    set({ theme });
  },

  toggleSidebar: () => {
    const next = !get().sidebarCollapsed;
    localStorage.setItem(STORAGE_KEY_SIDEBAR_COLLAPSED, String(next));
    set({ sidebarCollapsed: next });
  },

  setSidebarCollapsed: (collapsed) => {
    localStorage.setItem(STORAGE_KEY_SIDEBAR_COLLAPSED, String(collapsed));
    set({ sidebarCollapsed: collapsed });
  },

  setSessionSearch: (q) => set({ sessionSearch: q }),
  setValidationHint: (msg) => set({ validationHint: msg }),
  dismissNetworkAlert: () => set({ networkAlert: null }),

  setSettingsOpen: (open) => set({ settingsOpen: open }),
  setConsoleOpen: (open) => set({ consoleOpen: open }),
  setRenameTarget: (session) => set({ renameTarget: session }),
  setDeleteTarget: (session) => set({ deleteTarget: session }),
  setMobileSheetOpen: (open) => set({ mobileSheetOpen: open }),

  setSkill: (skillId, silent = false) => {
    const skill = get().skills.find((s) => s.id === skillId);
    set({ activeSkillId: skillId });
    if (!silent && skill) {
      toast.info(`已切换 Skill：[${skill.badge}] ${skill.name}`);
    }
  },

  saveModelConfig: (cfg, showSuccessToast = true) => {
    const clean: ModelConfig = {
      baseUrl: cfg.baseUrl.trim(),
      apiKey: cfg.apiKey.trim(),
      modelName: cfg.modelName.trim(),
      temperature: typeof cfg.temperature === "number" ? cfg.temperature : 0.3,
    };
    if (!clean.baseUrl || !clean.modelName) {
      toast.warning("请先填写 Base URL 和 Model Name");
      return false;
    }
    localStorage.setItem(STORAGE_KEY_CONFIG, JSON.stringify(clean));
    set({ modelConfig: clean });
    if (showSuccessToast) {
      toast.success("模型配置已保存，下次打开将自动回填");
    }
    return true;
  },

  testConnection: async (cfg) => {
    const targetCfg = cfg ?? get().modelConfig;
    if (!get().saveModelConfig(targetCfg, false)) return false;
    const savedCfg = get().modelConfig;
    try {
      const res = await api.testConnection(savedCfg);
      if (res.success) {
        const msg = res.message || "模型连接成功！";
        set({
          connectionStatus: "ok",
          connectionMessage: msg,
          networkAlert: null,
        });
        toast.success(msg);
        return true;
      } else {
        const msg = res.message || "模型连接失败";
        set({ connectionStatus: "err", connectionMessage: msg });
        toast.error(msg);
        return false;
      }
    } catch {
      const msg = "连接测试失败：无法访问后端服务或网络异常";
      set({ connectionStatus: "err", connectionMessage: msg });
      toast.error(msg);
      return false;
    }
  },

  loadSessions: async () => {
    try {
      const res = await api.listSessions();
      const list = res.success && Array.isArray(res.data) ? res.data : [];
      set({ sessions: list });

      const currentId = get().activeSessionId;
      if (currentId && list.some((s) => s.id === currentId)) {
        await get().selectSession(currentId);
      } else {
        localStorage.removeItem(STORAGE_KEY_ACTIVE_SESSION);
        set({ activeSessionId: null, activeSession: null });
      }
    } catch {
      toast.error("加载会话列表失败");
    }
  },

  selectSession: async (sessionId) => {
    if (get().isRunning) {
      toast.warning("当前正在生成回答，请稍候或先停止生成");
      return;
    }
    try {
      const res = await api.getSession(sessionId);
      if (res.success && res.data) {
        const session = res.data;
        localStorage.setItem(STORAGE_KEY_ACTIVE_SESSION, session.id);
        const skills = get().skills;
        const nextSkill =
          session.skillId && skills.some((s) => s.id === session.skillId)
            ? session.skillId
            : get().activeSkillId;
        set({
          activeSessionId: session.id,
          activeSession: session,
          activeSkillId: nextSkill,
          mobileSheetOpen: false,
        });
      }
    } catch {
      toast.error("加载会话详情失败");
    }
  },

  createSession: async () => {
    if (get().isRunning) {
      toast.warning("当前正在生成回答，请稍候或先停止生成");
      return;
    }
    localStorage.removeItem(STORAGE_KEY_ACTIVE_SESSION);
    set({
      activeSessionId: null,
      activeSession: null,
      networkAlert: null,
      validationHint: null,
      mobileSheetOpen: false,
    });
  },

  renameSession: async (sessionId, title) => {
    const trimmed = title.trim();
    try {
      const res = await api.renameSession(sessionId, trimmed);
      if (res.success && res.data) {
        const updatedTitle = res.data.title;
        set((state) => ({
          sessions: state.sessions.map((s) =>
            s.id === sessionId ? { ...s, title: updatedTitle } : s
          ),
          activeSession:
            state.activeSession?.id === sessionId
              ? { ...state.activeSession, title: updatedTitle }
              : state.activeSession,
        }));
        toast.success("会话重命名成功");
        return true;
      } else {
        toast.error(res.message || "重命名失败");
        return false;
      }
    } catch {
      toast.error("重命名请求失败");
      return false;
    }
  },

  deleteSession: async (sessionId) => {
    try {
      const res = await api.deleteSession(sessionId);
      if (res.success) {
        const remaining = get().sessions.filter((s) => s.id !== sessionId);
        const wasActive = get().activeSessionId === sessionId;
        set({ sessions: remaining });
        if (wasActive) {
          localStorage.removeItem(STORAGE_KEY_ACTIVE_SESSION);
          set({ activeSessionId: null, activeSession: null });
          if (remaining.length > 0) {
            await get().selectSession(remaining[0].id);
          }
        }
        toast.success("会话已删除");
        return true;
      } else {
        toast.error(res.message || "删除失败");
        return false;
      }
    } catch {
      toast.error("删除会话请求失败");
      return false;
    }
  },

  exportSession: async (sessionId) => {
    try {
      const res = await api.exportSession(sessionId);
      if (res.success && res.data) {
        toast.success(`导出成功！保存路径：${res.data.filePath}`, {
          duration: 5000,
        });
      } else {
        toast.warning(res.message || "导出失败");
      }
    } catch {
      toast.error("导出请求失败，请检查后端服务状态");
    }
  },

  downloadSession: (sessionId) => {
    if (IS_DEMO_MODE) {
      if (triggerDemoTxtDownload(sessionId)) {
        toast.success("已开始下载 TXT 问答记录");
      } else {
        toast.warning("当前会话暂无可下载内容");
      }
      return;
    }
    window.open(api.getDownloadUrl(sessionId), "_blank");
  },

  validateQuestionText: (text) => {
    const trimmed = text.trim();
    if (!trimmed) {
      return "提问内容不能为空，请输入课程相关问题后再发送。";
    }
    const maxLen = get().maxQuestionLength;
    if (trimmed.length > maxLen) {
      return `输入过长（当前 ${trimmed.length} 字，上限 ${maxLen} 字），请精简后重试。`;
    }
    return null;
  },

  sendQuestion: async (rawText, replaceLastTurn = false) => {
    if (get().isRunning) return;
    const question = rawText.trim();
    const err = get().validateQuestionText(question);
    if (err) {
      set({ validationHint: err });
      toast.warning(err);
      return;
    }
    set({ validationHint: null });

    const cfg = get().modelConfig;
    if (!get().saveModelConfig(cfg, false)) {
      set({ settingsOpen: true });
      return;
    }

    // Optimistic update (lazy session creation: backend creates & names on first message)
    const optimisticTitle =
      question.length > 24 ? `${question.slice(0, 24)}...` : question;
    let currentSession: QaSession = get().activeSession
      ? {
          ...get().activeSession!,
          messages: [...(get().activeSession!.messages || [])],
        }
      : {
          id: get().activeSessionId || "",
          title: optimisticTitle,
          skillId: get().activeSkillId,
          messages: [],
        };

    if (replaceLastTurn) {
      const msgs = currentSession.messages;
      while (msgs.length > 0 && msgs[msgs.length - 1].role !== "user") {
        msgs.pop();
      }
      if (msgs.length > 0 && msgs[msgs.length - 1].role === "user") {
        msgs.pop();
      }
    }

    const tempUserMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: question,
      timestamp: formatNow(),
      skillId: get().activeSkillId,
    };
    currentSession.messages.push(tempUserMsg);

    const controller = new AbortController();
    set({
      activeSession: currentSession,
      isRunning: true,
      streamingText: "",
      abortController: controller,
      networkAlert: null,
    });

    let accumulated = "";
    let receivedTerminal = false;

    const syncSessionSummary = (sessionId: string, title: string) => {
      set((state) => {
        const nowStr = formatNow();
        const idx = state.sessions.findIndex((s) => s.id === sessionId);
        let nextSessions: QaSession[];
        if (idx >= 0) {
          const updated = {
            ...state.sessions[idx],
            title,
            updatedAt: nowStr,
            skillId: state.activeSkillId,
          };
          nextSessions = [
            updated,
            ...state.sessions.slice(0, idx),
            ...state.sessions.slice(idx + 1),
          ];
        } else {
          nextSessions = [
            {
              id: sessionId,
              title: title || "新对话",
              skillId: state.activeSkillId,
              createdAt: nowStr,
              updatedAt: nowStr,
              messages: [],
            },
            ...state.sessions,
          ];
        }
        return { sessions: nextSessions };
      });
    };

    try {
      const { receivedTerminalEvent } = await streamAsk(
        {
          sessionId: get().activeSessionId,
          question,
          skillId: get().activeSkillId,
          modelConfig: get().modelConfig,
          replaceLastTurn,
        },
        controller.signal,
        {
          onMeta: (data) => {
            localStorage.setItem(STORAGE_KEY_ACTIVE_SESSION, data.sessionId);
            set((state) => ({
              activeSessionId: data.sessionId,
              activeSession: state.activeSession
                ? {
                    ...state.activeSession,
                    id: data.sessionId,
                    title: data.sessionTitle,
                  }
                : null,
            }));
            syncSessionSummary(data.sessionId, data.sessionTitle);
          },
          onChunk: (chunk) => {
            accumulated += chunk;
            set({ streamingText: accumulated });
          },
          onDone: (data) => {
            receivedTerminal = true;
            set((state) => ({
              connectionStatus: "ok",
              activeSession: state.activeSession
                ? {
                    ...state.activeSession,
                    messages: [
                      ...state.activeSession.messages,
                      data.modelMessage,
                    ],
                  }
                : null,
            }));
            syncSessionSummary(data.sessionId, data.sessionTitle);
          },
          onDegraded: (data) => {
            receivedTerminal = true;
            const reason = data.reason || "模型服务暂时不可用";
            toast.error(`模型连接异常：${reason}`);
            set((state) => ({
              connectionStatus: "err",
              networkAlert: reason,
              activeSession: state.activeSession
                ? {
                    ...state.activeSession,
                    messages: [
                      ...state.activeSession.messages,
                      data.modelMessage,
                    ],
                  }
                : null,
            }));
          },
          onValidationError: (msg) => {
            receivedTerminal = true;
            set((state) => {
              if (!state.activeSessionId) {
                return { validationHint: msg, activeSession: null };
              }
              return {
                validationHint: msg,
                activeSession: state.activeSession
                  ? {
                      ...state.activeSession,
                      messages: state.activeSession.messages.slice(0, -1),
                    }
                  : null,
              };
            });
            toast.warning(msg);
          },
        }
      );

      if (!receivedTerminalEvent && !receivedTerminal && accumulated) {
        const fallbackMsg: ChatMessage = {
          id: `model-${Date.now()}`,
          role: "model",
          content: accumulated,
          timestamp: formatNow(),
          modelName: get().modelConfig.modelName,
          degraded: false,
        };
        set((state) => ({
          activeSession: state.activeSession
            ? {
                ...state.activeSession,
                messages: [...state.activeSession.messages, fallbackMsg],
              }
            : null,
        }));
      }
    } catch (e: unknown) {
      if (e instanceof Error && e.name === "AbortError") {
        if (accumulated) {
          const stoppedMsg: ChatMessage = {
            id: `model-${Date.now()}`,
            role: "model",
            content: `${accumulated}\n\n> *（已手动停止生成）*`,
            timestamp: formatNow(),
            modelName: get().modelConfig.modelName,
            degraded: false,
          };
          set((state) => ({
            activeSession: state.activeSession
              ? {
                  ...state.activeSession,
                  messages: [...state.activeSession.messages, stoppedMsg],
                }
              : null,
          }));
        }
        toast.warning("已停止生成");
      } else {
        const reason = "网络连接中断或后端服务不可达，请检查网络及服务状态。";
        const degradedMsg: ChatMessage = {
          id: `model-${Date.now()}`,
          role: "model",
          content: `> **服务降级提示**：${reason}\n\n您可以检查模型配置后点击下方 **“超时/失败重试”** 重新发送本轮问题。`,
          timestamp: formatNow(),
          modelName: get().modelConfig.modelName,
          degraded: true,
        };
        toast.error(reason);
        set((state) => ({
          connectionStatus: "err",
          networkAlert: reason,
          activeSession: state.activeSession
            ? {
                ...state.activeSession,
                messages: [...state.activeSession.messages, degradedMsg],
              }
            : null,
        }));
      }
    } finally {
      set({
        isRunning: false,
        streamingText: "",
        abortController: null,
      });
    }
  },

  retryLastTurn: async () => {
    const msgs = get().activeSession?.messages || [];
    for (let i = msgs.length - 1; i >= 0; i--) {
      if (msgs[i].role === "user") {
        await get().sendQuestion(msgs[i].content, true);
        return;
      }
    }
    toast.warning("没有可重试的上一轮提问");
  },

  stop: () => {
    get().abortController?.abort();
  },
}));
