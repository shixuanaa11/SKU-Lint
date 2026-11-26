import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, FileCode, ShieldCheck } from "@phosphor-icons/react/dist/ssr";
import {
  PLATFORM_ORDER,
  RULE_SETS,
  type RuleDefinition,
} from "@skulint/core";
import { SiteFooter } from "@/components/site-footer";
import { SeverityBadge } from "@/components/severity-badge";
import { Button } from "@/components/ui/button";
import { PLATFORM_META } from "@/lib/platforms";

export const metadata: Metadata = {
  title: "Rule reference",
  description:
    "The deterministic 2026 image rules run by SKULint, grouped by marketplace with severity, slot and policy notes.",
};

const LAYER_LABEL: Record<string, string> = {
  L1_PIXEL: "L1 pixel",
  L2_METADATA: "L2 metadata",
  L15_MEDIAPIPE: "L1.5 ML",
  L3_BYOK_VLM: "L3 VLM",
};

function slotLabel(rule: RuleDefinition): string {
  if (rule.slots.length === 2) return "Main + secondary";
  if (rule.slots[0] === "main") return "Main only";
  return "Secondary only";
}

export default function RulesPage() {
  return (
    <>
      <section className="border-b border-line">
        <div className="mx-auto max-w-[1320px] px-4 pb-12 pt-12 sm:px-6 lg:px-8 lg:pb-16 lg:pt-16">
          <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-ink-muted">
                Rule reference
              </p>
              <h1 className="mt-4 max-w-[16ch] text-[clamp(2.2rem,4vw,3.2rem)] font-semibold leading-[1.02] tracking-[-0.04em] text-ink">
                The rules behind the verdict.
              </h1>
              <p className="mt-5 max-w-[52ch] text-[14px] leading-relaxed text-ink-muted">
                Every check maps to a marketplace policy and a deterministic
                measurement. The JSON files below are the source of truth, not
                the UI copy.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white/[0.025] px-2.5 py-1 text-[11px] text-ink-secondary">
                <FileCode size={13} className="text-ink-faint" aria-hidden="true" />
                Snapshot 2026.11
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white/[0.025] px-2.5 py-1 text-[11px] text-ink-secondary">
                <ShieldCheck size={13} className="text-success" aria-hidden="true" />
                Local only
              </span>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
        <div className="lg:grid lg:grid-cols-12 lg:gap-12">
          <aside className="hidden lg:col-span-3 lg:block">
            <nav aria-label="Rule sets" className="sticky top-20 py-10">
              <p className="mono-label uppercase">Marketplaces</p>
              <ul className="mt-3 space-y-0.5">
                {PLATFORM_ORDER.map((platform) => (
                  <li key={platform}>
                    <a
                      href={`#${platform}`}
                      className="flex items-center justify-between rounded-md px-2 py-1.5 text-[12px] text-ink-muted transition-colors hover:bg-white/[0.04] hover:text-ink"
                    >
                      <span>{PLATFORM_META[platform].label}</span>
                      <span className="font-mono text-[10px] text-ink-faint">
                        {RULE_SETS[platform].rules.length}
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
              <p className="mt-8 text-[11px] leading-relaxed text-ink-faint">
                Policies change without notice. Treat this page as the 2026.11
                snapshot and verify against the live marketplace policy before
                publishing.
              </p>
              <Button asChild variant="secondary" size="sm" className="mt-5">
                <Link href="/lint">
                  Run a check
                  <ArrowRight size={13} aria-hidden="true" />
                </Link>
              </Button>
            </nav>
          </aside>

          <div className="min-w-0 py-10 lg:col-span-9">
            {PLATFORM_ORDER.map((platform) => {
              const set = RULE_SETS[platform];
              const errorCount = set.rules.filter(
                (rule) => rule.severity === "error",
              ).length;

              return (
                <section
                  key={platform}
                  id={platform}
                  className="scroll-mt-20 border-b border-line pb-10 pt-10 first:pt-0 last:border-b-0 last:pb-0"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                      <div className="flex items-center gap-3">
                        <h2 className="text-[24px] font-semibold tracking-[-0.025em] text-ink">
                          {set.label}
                        </h2>
                        <span className="rounded-full border border-line px-2 py-0.5 font-mono text-[10px] text-ink-muted">
                          {set.version}
                        </span>
                      </div>
                      {set.notes ? (
                        <p className="mt-2 max-w-[64ch] text-[12px] leading-relaxed text-ink-muted">
                          {set.notes}
                        </p>
                      ) : null}
                    </div>
                    <p className="shrink-0 font-mono text-[10px] uppercase tracking-[0.06em] text-ink-faint">
                      {set.rules.length} checks / {errorCount} hard
                    </p>
                  </div>

                  <div className="mt-5 hidden overflow-hidden rounded-lg border border-line md:block">
                    <table className="w-full border-collapse text-left">
                      <thead>
                        <tr className="border-b border-line bg-panel">
                          <th scope="col" className="px-4 py-2.5 font-mono text-[9.5px] font-normal uppercase tracking-[0.08em] text-ink-faint">
                            Check
                          </th>
                          <th scope="col" className="w-[120px] px-4 py-2.5 font-mono text-[9.5px] font-normal uppercase tracking-[0.08em] text-ink-faint">
                            Applies
                          </th>
                          <th scope="col" className="w-[110px] px-4 py-2.5 font-mono text-[9.5px] font-normal uppercase tracking-[0.08em] text-ink-faint">
                            Layer
                          </th>
                          <th scope="col" className="w-[100px] px-4 py-2.5 font-mono text-[9.5px] font-normal uppercase tracking-[0.08em] text-ink-faint">
                            Severity
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {set.rules.map((rule) => (
                          <tr
                            key={rule.id}
                            className="border-b border-line align-top transition-colors last:border-b-0 hover:bg-white/[0.02]"
                          >
                            <td className="px-4 py-3">
                              <p className="font-mono text-[9.5px] uppercase tracking-[0.04em] text-ink-faint">
                                {rule.id}
                              </p>
                              <p className="mt-1 text-[12.5px] text-ink">{rule.title}</p>
                              {rule.policy ? (
                                <p className="mt-1 max-w-[62ch] text-[11px] leading-relaxed text-ink-muted">
                                  {rule.policy}
                                </p>
                              ) : null}
                            </td>
                            <td className="px-4 py-3 text-[11px] text-ink-muted">
                              {slotLabel(rule)}
                            </td>
                            <td className="px-4 py-3 font-mono text-[10px] text-ink-muted">
                              {LAYER_LABEL[rule.layer] ?? rule.layer}
                            </td>
                            <td className="px-4 py-3">
                              <SeverityBadge severity={rule.severity} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <ul className="mt-5 space-y-2 md:hidden">
                    {set.rules.map((rule) => (
                      <li
                        key={rule.id}
                        className="rounded-md border border-line bg-panel p-3"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="font-mono text-[9.5px] uppercase tracking-[0.04em] text-ink-faint">
                              {rule.id}
                            </p>
                            <p className="mt-1 text-[12.5px] text-ink">{rule.title}</p>
                          </div>
                          <SeverityBadge severity={rule.severity} />
                        </div>
                        {rule.policy ? (
                          <p className="mt-2 text-[11px] leading-relaxed text-ink-muted">
                            {rule.policy}
                          </p>
                        ) : null}
                        <p className="mt-2 font-mono text-[9.5px] uppercase tracking-[0.04em] text-ink-faint">
                          {slotLabel(rule)} / {LAYER_LABEL[rule.layer] ?? rule.layer}
                        </p>
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}

            <div className="mt-10 rounded-lg border border-line bg-panel p-5">
              <p className="mono-label uppercase">Adding a platform</p>
              <p className="mt-2 max-w-[70ch] text-[12px] leading-relaxed text-ink-muted">
                Each marketplace is a JSON file under{" "}
                <span className="font-mono text-[11px] text-ink-secondary">rules/</span>.
                Add a rule with a known check id and it will run in the worker
                without shipping a new bundle. Thresholds are data, not code.
              </p>
            </div>
          </div>
        </div>
      </div>

      <SiteFooter />
    </>
  );
}
