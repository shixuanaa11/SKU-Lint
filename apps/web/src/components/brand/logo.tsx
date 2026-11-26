import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <svg
        width="19"
        height="19"
        viewBox="0 0 20 20"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <path
          d="M3 7V4.6C3 3.72 3.72 3 4.6 3H7M13 3h2.4c.88 0 1.6.72 1.6 1.6V7M17 13v2.4c0 .88-.72 1.6-1.6 1.6H13M7 17H4.6C3.72 17 3 16.28 3 15.4V13"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinecap="round"
          className="text-ink-faint"
        />
        <rect x="7.6" y="7.6" width="4.8" height="4.8" rx="1.1" className="fill-accent" />
      </svg>
      <span className="text-[13.5px] font-semibold tracking-[-0.012em] text-ink">
        SKULint
      </span>
    </span>
  );
}
