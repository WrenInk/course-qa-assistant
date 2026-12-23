export interface SkillInfo {
  id: string;
  name: string;
  badge: string;
  description: string;
  defaultSkill: boolean;
}

export interface ModelConfig {
  baseUrl: string;
  apiKey: string;
  modelName: string;
  temperature: number;
}

export interface ChatMessage {
  id?: string;
  role: 'user' | 'model';
  content: string;
  timestamp: string;
  skillId?: string;
  modelName?: string;
  degraded?: boolean;
}

export interface QaSession {
  id: string;
  title: string;
  skillId?: string;
  createdAt?: string;
  updatedAt?: string;
  messages: ChatMessage[];
}

export interface ApiResult<T> {
  success: boolean;
  message?: string;
  data?: T;
  degraded?: boolean;
}

export interface MetaData {
  skills: SkillInfo[];
  defaultSkillId: string;
  maxQuestionLength: number;
  maxTitleLength: number;
}

export interface TestConnectionData {
  connected: boolean;
  message: string;
  latencyMs?: number;
}

export interface ExportResult {
  fileName: string;
  filePath: string;
}

export interface ConsoleResponse {
  output?: string;
  clearScreen?: boolean;
  degraded?: boolean;
  exportedPath?: string;
  skillId?: string;
  syncUi?: boolean;
  sessionId?: string;
}

export type ConnectionStatus = 'idle' | 'ok' | 'err';
export type ThemeMode = 'light' | 'dark' | 'system';

export type SessionGroupKey = 'today' | 'yesterday' | 'week' | 'earlier';
