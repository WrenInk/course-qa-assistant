import { Badge } from "@/components/ui/badge";
import { cn, getSkillEmoji } from "@/lib/utils";
import type { SkillInfo } from "@/lib/types";

interface SkillCardProps {
  skill: SkillInfo;
  active: boolean;
  onSelect: (id: string) => void;
}

export function SkillCard({ skill, active, onSelect }: SkillCardProps) {
  return (
    <button
      type="button"
      onClick={() => onSelect(skill.id)}
      className={cn(
        "group relative flex flex-col items-start gap-2 rounded-2xl p-[1px] text-left transition-all duration-200 cursor-pointer",
        active
          ? "bg-brand-gradient shadow-soft"
          : "bg-border hover:bg-primary/40"
      )}
    >
      <div
        className={cn(
          "flex h-full w-full flex-col gap-1.5 rounded-[15px] p-3.5 transition-colors",
          active
            ? "bg-card/95 backdrop-blur-xl"
            : "bg-card/75 backdrop-blur-md group-hover:bg-card/90"
        )}
      >
        <div className="flex w-full items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xl leading-none" aria-hidden="true">
              {getSkillEmoji(skill.id)}
            </span>
            <span className="truncate font-semibold text-sm text-foreground">
              {skill.name}
            </span>
          </div>
          <Badge
            variant={active ? "default" : "secondary"}
            className={cn(
              "shrink-0 text-[11px] font-medium px-2 py-0.5 rounded-full",
              active && "bg-brand-gradient text-white border-0"
            )}
          >
            {skill.badge}
          </Badge>
        </div>
        <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
          {skill.description}
        </p>
      </div>
    </button>
  );
}
