import Image from "next/image";
import { FileText, ShieldCheck } from "@phosphor-icons/react/dist/ssr";
import { SeverityBadge } from "@/components/severity-badge";

/**
 * A static preview of the workbench rendered with the real design tokens and
 * report vocabulary. The sample image is a generated fixture, not a fake
 * screenshot.
 */
export function HeroPreview() {
  return (
    <div className="relative mx-auto w-full max-w-[500px]">
      <div className="overflow-hidden rounded-lg border border-line bg-panel shadow-[0_28px_90px_rgba(0,0,0,0.55)]">
        <div className="flex h-10 items-center gap-2 border-b border-line px-3">
          <FileText size={14} className="text-ink-faint" aria-hidden="true" />
          <span className="hash truncate text-ink-secondary">serum-50ml.png</span>
          <span className="ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line bg-white/[0.025] px-2 py-0.5 text-[10px] text-ink-muted">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
            Amazon main
          </span>
        </div>

        <div className="checkerboard p-2.5">
          <div className="relative aspect-[5/4] overflow-hidden rounded-md border border-line-strong/60 bg-white">
            <Image
              src="/samples/off-white-backdrop.png"
              alt="Sample product bottle on a near-white background"
              fill
              priority
              sizes="(min-width: 1024px) 500px, 90vw"
              className="object-contain"
            />
            <div className="absolute left-2.5 top-2.5 inline-flex items-center gap-1.5 rounded-[4px] border border-black/10 bg-white/95 px-2 py-1 font-mono text-[9.5px] text-neutral-600 shadow-sm">
              RGB 252 252 253
            </div>
          </div>
        </div>

        <div className="border-t border-line px-4 py-3.5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-baseline gap-2">
                <span className="tnum text-[32px] font-semibold leading-none tracking-[-0.04em] text-ink">
                  52
                </span>
                <span className="text-[11px] text-ink-faint">/ 100</span>
              </div>
              <p className="mt-1 text-[11px] text-ink-muted">
                2 errors, 2 warnings on Amazon
              </p>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-error/30 bg-error/10 px-2.5 py-1 text-[11px] font-medium text-error">
              High risk
            </span>
          </div>

          <div className="mt-3 divide-y divide-line border-t border-line">
            <PreviewIssue
              severity="error"
              rule="px_pure_white"
              title="Pure white background"
              value="100.0%"
            />
            <PreviewIssue
              severity="error"
              rule="px_edge_touch"
              title="No pixels on the 1px frame"
              value="4,092 px"
            />
          </div>

          <div className="mt-2.5 flex items-center gap-1.5 text-[10px] text-ink-faint">
            <ShieldCheck size={12} className="text-success" aria-hidden="true" />
            L1 pixel engine, 6 rules, 38 ms, processed on this device
          </div>
        </div>
      </div>
    </div>
  );
}

function PreviewIssue({
  severity,
  rule,
  title,
  value,
}: {
  severity: "error" | "warning";
  rule: string;
  title: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-3 py-2.5">
      <SeverityBadge severity={severity} showIcon={false} className="w-[58px] justify-center" />
      <div className="min-w-0">
        <p className="truncate text-[12px] text-ink">{title}</p>
        <p className="mono-label mt-0.5 uppercase">{rule}</p>
      </div>
      <span className="tnum ml-auto shrink-0 text-[11px] text-ink-muted">{value}</span>
    </div>
  );
}
