import { useState } from "react";
import {
  BookOpenCheck,
  Check,
  ChevronDown,
  ClipboardCheck,
  Compass,
  Lightbulb,
  Sparkles,
} from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { useChatStore } from "@/store/chat-store";

const SKILL_ICON: Record<string, typeof Sparkles> = {
  standard_qa: BookOpenCheck,
  problem_solving: Lightbulb,
  concept_deep_dive: Compass,
  quiz_practice: ClipboardCheck,
};

export function SkillPicker() {
  const [open, setOpen] = useState(false);
  const skills = useChatStore((s) => s.skills);
  const activeSkillId = useChatStore((s) => s.activeSkillId);
  const setSkill = useChatStore((s) => s.setSkill);

  const current = skills.find((s) => s.id === activeSkillId) || skills[0];
  const CurrentIcon = current ? SKILL_ICON[current.id] ?? Sparkles : Sparkles;
  const isDefault = !current || current.id === "standard_qa";

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-expanded={open}
          aria-label="切换答疑助手技能"
          className={cn(
            "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[13px] transition cursor-pointer",
            isDefault
              ? "border-hairline text-ink-muted hover:bg-surface-muted hover:text-ink"
              : "border-terracotta/30 bg-terracotta-soft text-terracotta hover:border-terracotta/50"
          )}
        >
          <CurrentIcon className="h-3.5 w-3.5" />
          <span className="max-w-[120px] truncate">
            {current ? current.name : "标准答疑"}
          </span>
          <ChevronDown
            className={cn("h-3.5 w-3.5 transition", open && "rotate-180")}
          />
        </button>
      </PopoverTrigger>

      <PopoverContent
        side="top"
        align="start"
        sideOffset={8}
        collisionPadding={{ top: 68, bottom: 12, left: 12, right: 12 }}
        className="z-50 max-h-[min(420px,var(--radix-popover-content-available-height))] w-[340px] gap-0 overflow-y-auto rounded-2xl border border-hairline/70 bg-popover p-1.5 shadow-pop ring-0"
      >
        <div className="px-2.5 pt-1 pb-1 text-xs text-ink-faint">
          选择答疑技能（Skill）
        </div>
        {skills.map((s) => {
          const Icon = SKILL_ICON[s.id] ?? Sparkles;
          const selected = s.id === activeSkillId;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                setSkill(s.id);
                setOpen(false);
              }}
              className="flex w-full items-start gap-2.5 rounded-xl px-2.5 py-1.5 text-left transition hover:bg-surface-muted cursor-pointer"
            >
              <Icon className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted" />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5">
                  <span className="text-sm text-ink">{s.name}</span>
                  {s.badge && (
                    <span className="rounded-md bg-surface-muted px-1.5 py-0.5 text-[10px] text-ink-muted">
                      {s.badge}
                    </span>
                  )}
                </span>
                <span className="mt-0.5 line-clamp-2 text-xs leading-tight text-ink-faint">
                  {s.description}
                </span>
              </span>
              {selected && (
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-terracotta" />
              )}
            </button>
          );
        })}
      </PopoverContent>
    </Popover>
  );
}
