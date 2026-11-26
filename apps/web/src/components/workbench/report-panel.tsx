"use client";

import * as React from "react";
import {
  CheckCircle,
  Copy,
  FileArrowDown,
  Scan,
  ShieldCheck,
  Sparkle,
  WarningOctagon,
} from "@phosphor-icons/react";
import {
  formatBytes,
  formatLabel,
  percent,
  rulePolicy,
  type AuditIssue,
  type PlatformId,
  type SlotType,
} from "@skulint/core";
import { PrivacyBadge } from "@/components/privacy-badge";
import { SeverityBadge, StatusBadge } from "@/components/severity-badge";
import { Button } from "@/components/ui/button";
import { PLATFORM_META } from "@/lib/platforms";
import { cn } from "@/lib/utils";
import type { StageEntry } from "./stage";

export function ReportPanel({
  entry,
  platforms,
  slot,
  activeIssueId,
  onFocusIssue,
  onOpenDisclosure,
  onOpenAutofix,
  onExport,
  onRetry,
}: {
  entry: StageEntry | null;
  platforms: PlatformId[];
  slot: SlotType;
  activeIssueId: string | null;
  onFocusIssue: (issue: AuditIssue) => void;
  onOpenDisclosure: () => void;
  onOpenAutofix: (issue: AuditIssue) => void;
  onExport: () => void;
  onRetry: () => void;
}) {
  if (!entry) {
    return <EmptyReport />;
  }

  if (entry.status === "error") {
    return (
      <div className="flex h-full flex-col items-center justify-center px-6 text-center">
        <span className="flex h-10 w-10 items-center justify-center rounded-md border border-error/25 bg-error/10 text-error">
          <WarningOctagon size={20} aria-hidden="true" />
        </span>
        <h2 className="mt-4 text-[15px] font-medium text-ink">This image could not be read</h2>
        <p className="mt-2 max-w-[300px] text-[12px] leading-relaxed text-ink-muted">
          {entry.error ?? "The decoder rejected the file."} Nothing was uploaded.
        </p>
        <Button variant="secondary" size="sm" className="mt-4" onClick={onRetry}>
          Try again
        </Button>
      </div>
    );
  }

  const report = entry.report;
  if (!report) {
    return <ReportSkeleton />;
  }

  const errors = report.issues.filter((issue) => issue.severity === "error").length;
  const warnings = report.issues.filter((issue) => issue.severity === "warning").length;
  const infos = report.issues.filter((issue) => issue.severity === "info").length;

  return (
    <div className="flex h-full flex-col">
      <div className="shrink-0 border-b border-line bg-panel px-5 pb-4 pt-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="mono-label uppercase">Audit report</p>
            <h2 className="mt-1 truncate text-[13px] font-medium text-ink" title={entry.name}>
              {entry.name}
            </h2>
          </div>
          <StatusBadge status={report.overallStatus} className="shrink-0" />
        </div>

        <div className="mt-4 flex items-center gap-4">
          <ScoreRing score={report.score} status={report.overallStatus} />
          <div className="min-w-0">
            <p className="text-[13px] text-ink">
              {report.issues.length === 0
                ? "Every loaded rule passed."
                : `${plural(errors, "error")}, ${plural(warnings, "warning")}${infos ? `, ${plural(infos, "info")}` : ""}`}
            </p>
            <p className="mt-0.5 text-[11px] text-ink-muted">
              {report.evaluatedRules} rules, {report.platformsEvaluated.length} platforms,{" "}
              {Math.max(1, Math.round(report.durationMs ?? 0))} ms
            </p>
            <div className="mt-2 flex flex-wrap gap-1">
              {platforms.map((platform) => {
                const count = report.issues.filter((issue) => issue.platform === platform).length;
                return (
                  <span
                    key={platform}
                    title={`${PLATFORM_META[platform].label}: ${count} issue(s)`}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-[4px] border px-1.5 py-0.5 font-mono text-[9.5px] uppercase tracking-[0.04em]",
                      count > 0
                        ? "border-error/20 bg-error/[0.07] text-error/90"
                        : "border-success/20 bg-success/[0.06] text-success/90",
                    )}
                  >
                    <span
                      className={cn(
                        "h-1 w-1 rounded-full",
                        count > 0 ? "bg-error" : "bg-success",
                      )}
                      aria-hidden="true"
                    />
                    {PLATFORM_META[platform].short}
                    <span className="tnum opacity-70">{count}</span>
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="scroll-thin min-h-0 flex-1 overflow-y-auto">
        <section aria-labelledby="issues-heading">
          <div className="flex items-center justify-between gap-3 px-5 pb-2 pt-4">
            <h3 id="issues-heading" className="mono-label uppercase">
              Issues
            </h3>
            <span className="font-mono text-[10px] text-ink-faint">
              {slot === "main" ? "main slot" : "secondary slot"}
            </span>
          </div>

          {report.issues.length === 0 ? (
            <div className="mx-5 mb-4 rounded-md border border-success/25 bg-success/[0.06] p-4">
              <div className="flex items-center gap-2 text-success">
                <CheckCircle size={16} weight="fill" aria-hidden="true" />
                <p className="text-[12.5px] font-medium">No violations found</p>
              </div>
              <p className="mt-1.5 text-[11.5px] leading-relaxed text-ink-muted">
                This image clears every deterministic rule for the selected
                platforms. Semantic text and badge checks require the optional
                vision layer.
              </p>
            </div>
          ) : (
            <ul className="border-t border-line">
              {report.issues.map((issue) => (
                <IssueRow
                  key={`${issue.platform}:${issue.ruleId}`}
                  issue={issue}
                  active={activeIssueId === `${issue.platform}:${issue.ruleId}`}
                  onFocus={() => onFocusIssue(issue)}
                  onAutofix={() => onOpenAutofix(issue)}
                />
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="metrics-heading" className="mt-2">
          <div className="px-5 pb-2 pt-4">
            <h3 id="metrics-heading" className="mono-label uppercase">
              Measurements
            </h3>
          </div>
          <div className="grid grid-cols-2 gap-px border-y border-line bg-line">
            <MetricCell
              label="Non-white bg"
              value={percent(report.metrics.nonPureWhiteBgRatio ?? 0, 2)}
              failing={report.issues.some((issue) => issue.ruleId === "px_pure_white")}
            />
            <MetricCell
              label="Subject fill"
              value={percent(report.metrics.subjectFillRatio ?? 0, 1)}
              failing={report.issues.some((issue) => issue.ruleId === "px_fill_ratio")}
            />
            <MetricCell
              label="Halo band"
              value={percent(report.metrics.haloPixelRatio ?? 0, 2)}
              failing={report.issues.some((issue) => issue.ruleId === "px_cutout_halo")}
            />
            <MetricCell
              label="Frame pixels"
              value={`${report.metrics.edgeTouchPixels ?? 0} px`}
              failing={report.issues.some((issue) => issue.ruleId === "px_edge_touch")}
            />
          </div>
        </section>

        <section aria-labelledby="disclosure-heading" className="border-b border-line px-5 py-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 id="disclosure-heading" className="mono-label uppercase">
                AI disclosure
              </h3>
              <p className="mt-2 text-[12px] leading-relaxed text-ink-muted">
                Amazon checks <span className="font-mono text-[11px] text-ink-secondary">dc:subject</span>{" "}
                for the synthetic-performer tag. GMC reads the IPTC source type.
              </p>
            </div>
            <span
              className={cn(
                "shrink-0 rounded-full border px-2 py-0.5 text-[10px]",
                report.metadata.hasAmazonSyntheticXmp
                  ? "border-success/25 bg-success/10 text-success"
                  : "border-line bg-raised text-ink-muted",
              )}
            >
              {report.metadata.hasAmazonSyntheticXmp ? "Tagged" : "Not tagged"}
            </span>
          </div>

          <dl className="mt-4 divide-y divide-line border-y border-line">
            <MetaRow label="XMP dc:subject">
              {report.metadata.hasAmazonSyntheticXmp
                ? "contains-synthetic-performer"
                : report.metadata.xmpPresent
                  ? "present, tag missing"
                  : "no XMP packet"}
            </MetaRow>
            <MetaRow label="DigitalSourceType">
              {shortSourceType(report.metadata.iptcDigitalSourceType)}
            </MetaRow>
            <MetaRow label="ICC profile">
              {report.metadata.hasIccProfile ? report.dimensions.colorSpace : "none, sRGB assumed"}
            </MetaRow>
            <MetaRow label="Alpha / frames">
              {report.metadata.hasAlpha ? "alpha" : "opaque"} /{" "}
              {report.metadata.frameCount ?? 1}
            </MetaRow>
          </dl>

          <Button
            variant="secondary"
            size="sm"
            className="mt-4 w-full"
            onClick={onOpenDisclosure}
          >
            <ShieldCheck size={14} aria-hidden="true" />
            Write disclosure metadata
          </Button>
          <p className="mt-2 text-[10.5px] leading-relaxed text-ink-faint">
            The file is patched in this tab. A SHA-256 receipt is generated for
            the original bytes.
          </p>
        </section>

        <section className="px-5 py-5">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={onExport} className="-ml-2">
              <FileArrowDown size={14} aria-hidden="true" />
              Export report
            </Button>
            <CopyHash sha={report.sha256} />
          </div>
          <div className="mt-3 flex items-start gap-2 text-[10.5px] leading-relaxed text-ink-faint">
            <ShieldCheck size={12} className="mt-0.5 shrink-0 text-success" aria-hidden="true" />
            <p>
              {formatBytes(report.dimensions.fileSizeBytes)} ·{" "}
              {formatLabel(report.dimensions.format)} · processed on this device.
              Human review is still required for glare, liquids and fine print.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}

function ScoreRing({
  score,
  status,
}: {
  score: number;
  status: "pass" | "warning" | "high_risk_suppression";
}) {
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - score / 100);
  const color =
    status === "pass" ? "text-success" : status === "warning" ? "text-warning" : "text-error";

  return (
    <div className="relative h-16 w-16 shrink-0" role="img" aria-label={`Compliance score ${score} of 100`}>
      <svg viewBox="0 0 64 64" className={cn("h-16 w-16 -rotate-90", color)}>
        <circle
          cx="32"
          cy="32"
          r={radius}
          fill="none"
          strokeWidth="5"
          className="stroke-line-strong"
        />
        <circle
          cx="32"
          cy="32"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <span className="tnum absolute inset-0 flex items-center justify-center text-[20px] font-semibold text-ink">
        {score}
      </span>
    </div>
  );
}

function IssueRow({
  issue,
  active,
  onFocus,
  onAutofix,
}: {
  issue: AuditIssue;
  active: boolean;
  onFocus: () => void;
  onAutofix: () => void;
}) {
  const policy = rulePolicy(issue.platform, issue.ruleId);

  return (
    <li
      id={`issue-${issue.platform}-${issue.ruleId}`}
      className={cn(
        "border-b border-line px-5 py-4 transition-colors",
        active && "bg-accent-soft/40",
      )}
    >
      <div className="flex items-start gap-2.5">
        <SeverityBadge severity={issue.severity} showIcon={false} className="mt-0.5 shrink-0" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h4 className="text-[12.5px] font-medium leading-snug text-ink">{issue.title}</h4>
            <span className="font-mono text-[9.5px] uppercase tracking-[0.04em] text-ink-faint">
              {PLATFORM_META[issue.platform].short}
            </span>
          </div>
          <p className="mt-1.5 text-[11.5px] leading-relaxed text-ink-muted">{issue.message}</p>

          {(issue.measuredValue !== undefined || issue.expectedValue !== undefined) && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {issue.measuredValue !== undefined ? (
                <span className="rounded-[4px] border border-line bg-raised px-1.5 py-0.5 text-[10px] text-ink-muted">
                  Measured <span className="text-ink-secondary">{issue.measuredValue}</span>
                </span>
              ) : null}
              {issue.expectedValue !== undefined ? (
                <span className="rounded-[4px] border border-line bg-raised px-1.5 py-0.5 text-[10px] text-ink-muted">
                  Required <span className="text-ink-secondary">{issue.expectedValue}</span>
                </span>
              ) : null}
            </div>
          )}

          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onFocus}
              className="text-[10.5px] text-ink-faint underline-offset-2 transition-colors hover:text-ink-secondary hover:underline"
            >
              Show on image
            </button>
            {issue.fixAction?.type === "commercial_autofix_cta" ? (
              <button
                type="button"
                onClick={onAutofix}
                className="inline-flex items-center gap-1 rounded-[4px] border border-accent/25 bg-accent-soft px-1.5 py-0.5 text-[10px] text-accent-bright transition-colors hover:border-accent/50 hover:bg-accent/20"
              >
                <Sparkle size={10} aria-hidden="true" />
                Auto-Fix with AI
              </button>
            ) : null}
            {policy ? (
              <details className="group">
                <summary className="cursor-pointer list-none text-[10.5px] text-ink-faint transition-colors hover:text-ink-secondary [&::-webkit-details-marker]:hidden">
                  Policy
                </summary>
                <p className="mt-1.5 max-w-[46ch] text-[10.5px] leading-relaxed text-ink-faint">
                  {policy}
                </p>
              </details>
            ) : null}
          </div>
        </div>
      </div>
    </li>
  );
}

function MetricCell({
  label,
  value,
  failing,
}: {
  label: string;
  value: string;
  failing: boolean;
}) {
  return (
    <div className="bg-panel px-5 py-3">
      <div className="flex items-center gap-1.5">
        <span
          className={cn("h-1.5 w-1.5 rounded-full", failing ? "bg-error" : "bg-success")}
          aria-hidden="true"
        />
        <span className="font-mono text-[9.5px] uppercase tracking-[0.04em] text-ink-faint">
          {label}
        </span>
      </div>
      <p className="tnum mt-1 text-[16px] font-medium text-ink">{value}</p>
    </div>
  );
}

function MetaRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2">
      <dt className="text-[11px] text-ink-muted">{label}</dt>
      <dd className="max-w-[62%] break-all text-right font-mono text-[10px] leading-relaxed text-ink-secondary">
        {children}
      </dd>
    </div>
  );
}

function CopyHash({ sha }: { sha: string }) {
  const [copied, setCopied] = React.useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(sha);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1_600);
    } catch {
      setCopied(false);
    }
  };

  return (
    <button
      type="button"
      onClick={copy}
      className="inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-[11px] text-ink-faint transition-colors hover:bg-white/[0.055] hover:text-ink-secondary"
      aria-label="Copy SHA-256 hash"
    >
      <Copy size={13} aria-hidden="true" />
      {copied ? "Copied" : "Copy hash"}
    </button>
  );
}

function EmptyReport() {
  return (
    <div className="flex h-full flex-col justify-center px-6 py-10">
      <span className="flex h-10 w-10 items-center justify-center rounded-md border border-line bg-raised">
        <Scan size={19} className="text-ink-faint" aria-hidden="true" />
      </span>
      <h2 className="mt-4 text-[16px] font-medium text-ink">No report yet</h2>
      <p className="mt-2 max-w-[34ch] text-[12px] leading-relaxed text-ink-muted">
        Add an image to run the local pixel and metadata layers. Results appear
        here with the exact measurement behind every rule.
      </p>
      <ul className="mt-6 space-y-3 border-t border-line pt-5">
        {[
          ["L1", "Pure white, fill, edge and halo checks"],
          ["L2", "ICC, XMP and IPTC disclosure parsing"],
          ["Receipt", "SHA-256 record for every export"],
        ].map(([tag, text]) => (
          <li key={tag} className="flex items-start gap-3">
            <span className="mt-0.5 w-10 shrink-0 font-mono text-[10px] text-accent-bright">
              {tag}
            </span>
            <span className="text-[11.5px] leading-relaxed text-ink-muted">{text}</span>
          </li>
        ))}
      </ul>
      <PrivacyBadge className="mt-6 self-start" />
    </div>
  );
}

function ReportSkeleton() {
  return (
    <div className="flex h-full flex-col" aria-busy="true" aria-live="polite">
      <div className="border-b border-line px-5 pb-4 pt-4">
        <div className="skeleton h-3 w-20 rounded-[2px]" />
        <div className="mt-3 flex items-center gap-4">
          <div className="skeleton h-16 w-16 rounded-full" />
          <div className="flex-1 space-y-2">
            <div className="skeleton h-3 w-40 rounded-[2px]" />
            <div className="skeleton h-2.5 w-28 rounded-[2px]" />
            <div className="flex gap-1">
              <div className="skeleton h-4 w-12 rounded-[4px]" />
              <div className="skeleton h-4 w-12 rounded-[4px]" />
            </div>
          </div>
        </div>
      </div>
      <div className="space-y-1 px-5 py-4">
        <div className="skeleton h-2.5 w-16 rounded-[2px]" />
        {[0, 1, 2].map((index) => (
          <div key={index} className="border-b border-line py-4">
            <div className="skeleton h-3 w-3/4 rounded-[2px]" />
            <div className="skeleton mt-2 h-2.5 w-full rounded-[2px]" />
            <div className="skeleton mt-1.5 h-2.5 w-2/3 rounded-[2px]" />
          </div>
        ))}
      </div>
      <p className="px-5 text-[11px] text-ink-faint">Reading pixels in the worker...</p>
    </div>
  );
}

function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

function shortSourceType(value?: string): string {
  if (!value) return "not set";
  const part = value.split("/").pop();
  return part || value;
}
