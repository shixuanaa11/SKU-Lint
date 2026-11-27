"use client";

import type { Severity } from "@skulint/core";
import { useI18n } from "@/lib/i18n/provider";
import { cn } from "@/lib/utils";

const DOT_COLOR: Record<Severity, string> = {
  error: "bg-error",
  warning: "bg-warning",
  info: "bg-muted-foreground",
  pass: "bg-success",
};

export function SeverityBadge({
  severity,
  className,
}: {
  severity: Severity;
  className?: string;
  showIcon?: boolean;
}) {
  const { t } = useI18n();

  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 text-[12px] font-medium text-foreground",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn("h-2 w-2 shrink-0 rounded-full", DOT_COLOR[severity])}
      />
      {t.common.severity[severity]}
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
  const { t } = useI18n();
  const dot =
    status === "pass"
      ? "bg-success"
      : status === "warning"
        ? "bg-warning"
        : "bg-error";
  const label =
    status === "pass"
      ? t.common.status.pass
      : status === "warning"
        ? t.common.status.warning
        : t.common.status.high;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 text-[13px] font-medium text-foreground",
        className,
      )}
    >
      <span aria-hidden="true" className={cn("h-2 w-2 shrink-0 rounded-full", dot)} />
      {label}
    </span>
  );
}
