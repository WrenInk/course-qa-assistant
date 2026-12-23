import { cn } from "@/lib/utils";

/**
 * Minimalist black-and-white line-art pen logo.
 */
export function BrandMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <div
      className={cn(
        "flex shrink-0 items-center justify-center rounded-lg bg-ink text-surface select-none",
        className
      )}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" className="h-[64%] w-[64%]" fill="none">
        <path
          d="M16.6 4.4a2.1 2.1 0 0 1 3 3L9.3 17.7 4.5 19.5l1.8-4.8L16.6 4.4Z"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M14.1 6.9l3 3"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
        <path
          d="M12.5 19.5h7"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}
