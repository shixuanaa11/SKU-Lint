import type { Severity } from "@skulint/core";
import {
  CheckCircle,
  Info,
  Warning,
  WarningOctagon,
} from "@phosphor-icons/react/dist/ssr";
import { cn } from "@/lib/utils";

const CONFIG: Record<
  Exclude<Severity, "pass">,
  { label: string; icon: typeof Warning; text: string; border: string; bg: string }
> = {
  error: {
    label: "Error",
    icon: WarningOctagon,
    text: "text-error",
    border: "border-error/25",
    bg: "bg-error/10",
  },
  warning: {
    label: "Warning",
    icon: Warning,
    text: "text-warning",
    border: "border-warning/25",
    bg: "bg-warning/10",
  },
  info: {
    label: "Info",
    icon: Info,
    text: "text-accent-bright",
    border: "border-accent/25",
    bg: "bg-accent-soft",
  },
};

export function SeverityBadge({
  severity,
  className,
  showIcon = true,
}: {
  severity: Severity;
  className?: string;
  showIcon?: boolean;
}) {
  if (severity === "pass") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 rounded-full border border-success/25 bg-success/10 px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.06em] text-success",
          className,
        )}
      >
        {showIcon ? <CheckCircle size={11} weight="fill" aria-hidden="true" /> : null}
        Pass
      </span>
    );
  }

  const config = CONFIG[severity];
  const Icon = config.icon;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.06em]",
        config.text,
        config.border,
        config.bg,
        className,
      )}
    >
      {showIcon ? <Icon size={11} weight="fill" aria-hidden="true" /> : null}
      {config.label}
    </span>
  );
}

export function StatusBadge({
  status,
  className,
}: {
  status: "high_risk_suppression" | "warning" | "pass";
  className?: string;
}) {
  if (status === "pass") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full border border-success/30 bg-success/10 px-2.5 py-1 text-[11px] font-medium text-success",
          className,
        )}
      >
        <CheckCircle size={12} weight="fill" aria-hidden="true" />
        Ready to publish
      </span>
    );
  }
  if (status === "warning") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full border border-warning/30 bg-warning/10 px-2.5 py-1 text-[11px] font-medium text-warning",
          className,
        )}
      >
        <Warning size={12} weight="fill" aria-hidden="true" />
        Needs review
      </span>
    );
  }
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-error/30 bg-error/10 px-2.5 py-1 text-[11px] font-medium text-error",
        className,
      )}
    >
      <WarningOctagon size={12} weight="fill" aria-hidden="true" />
      High risk
    </span>
  );
}
