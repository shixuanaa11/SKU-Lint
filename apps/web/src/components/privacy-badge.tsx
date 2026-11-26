import { ShieldCheck } from "@phosphor-icons/react/dist/ssr";
import { cn } from "@/lib/utils";

export function PrivacyBadge({
  className,
  label = "100% local processing",
  title = "Your product photos never leave your browser.",
}: {
  className?: string;
  label?: string;
  title?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-line bg-white/[0.025] px-2.5 py-1 text-[11px] font-medium text-ink-secondary",
        className,
      )}
      title={title}
    >
      <ShieldCheck
        size={13}
        weight="regular"
        className="text-success"
        aria-hidden="true"
      />
      {label}
    </span>
  );
}
