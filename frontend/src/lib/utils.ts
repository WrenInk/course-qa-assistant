import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { QaSession, SessionGroupKey } from "./types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatNow(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

export function parseBackendDate(ts?: string): Date | undefined {
  if (!ts) return undefined;
  const iso = ts.includes("T") ? ts : ts.replace(" ", "T");
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? undefined : d;
}

export function formatRelativeTime(ts?: string): string {
  const d = parseBackendDate(ts);
  if (!d) return "";
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  if (diffMs < 60_000) return "刚刚";
  if (diffMs < 3_600_000) return `${Math.floor(diffMs / 60_000)} 分钟前`;
  if (diffMs < 86_400_000 && d.getDate() === now.getDate()) {
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  }
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (
    d.getFullYear() === yesterday.getFullYear() &&
    d.getMonth() === yesterday.getMonth() &&
    d.getDate() === yesterday.getDate()
  ) {
    return "昨天";
  }
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

export const SESSION_GROUP_LABELS: Record<SessionGroupKey, string> = {
  today: "今天",
  yesterday: "昨天",
  week: "近 7 天",
  earlier: "更早",
};

export function groupSessionsByDate(
  sessions: QaSession[]
): { key: SessionGroupKey; label: string; items: QaSession[] }[] {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfYesterday = startOfToday - 86_400_000;
  const startOfWeek = startOfToday - 7 * 86_400_000;

  const buckets: Record<SessionGroupKey, QaSession[]> = {
    today: [],
    yesterday: [],
    week: [],
    earlier: [],
  };

  for (const s of sessions) {
    const d = parseBackendDate(s.updatedAt || s.createdAt);
    const t = d ? d.getTime() : startOfToday;
    if (t >= startOfToday) {
      buckets.today.push(s);
    } else if (t >= startOfYesterday) {
      buckets.yesterday.push(s);
    } else if (t >= startOfWeek) {
      buckets.week.push(s);
    } else {
      buckets.earlier.push(s);
    }
  }

  return (["today", "yesterday", "week", "earlier"] as SessionGroupKey[])
    .filter((k) => buckets[k].length > 0)
    .map((k) => ({ key: k, label: SESSION_GROUP_LABELS[k], items: buckets[k] }));
}

export function getSkillEmoji(skillId?: string): string {
  switch (skillId) {
    case "standard_qa":
      return "📘";
    case "problem_solving":
      return "🧩";
    case "concept_deep_dive":
      return "🔬";
    case "quiz_practice":
      return "📝";
    default:
      return "💬";
  }
}
