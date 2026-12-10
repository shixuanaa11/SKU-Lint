"use client";

import Link from "next/link";
import { ArrowRight, ArrowUpRight, ShieldCheck } from "lucide-react";
import { PLATFORM_ORDER, RULE_SETS, type RuleDefinition } from "@skulint/core";
import { SiteFooter } from "@/components/site-footer";
import { SeverityBadge } from "@/components/severity-badge";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/provider";
import { platformNotes, rulePolicyText, ruleTitle } from "@/lib/i18n/rules";
import { PLATFORM_META } from "@/lib/platforms";
import { PLATFORM_SEO_PROFILES } from "@/lib/seo";
import { PlatformIcon } from "@/components/brand/platform-icon";

export function RulesContent() {
  const { t, locale, href } = useI18n();
  const r = t.rulesPage;

  const slotLabel = (rule: RuleDefinition): string => {
    if (rule.slots.length === 2) return r.slotBoth;
    if (rule.slots[0] === "main") return r.slotMain;
    return r.slotSecondary;
  };

  return (
    <>
      <section className="border-b border-border">
        <div className="page-container pb-10 pt-10 lg:pb-14 lg:pt-14">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h1 className="text-[28px] font-medium leading-[1.2] tracking-[-0.025em] text-foreground sm:text-[32px]">
                {r.title}
              </h1>
              <p className="mt-3 max-w-[56ch] text-[14px] leading-relaxed text-ink-secondary">
                {r.body}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[13px] text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck size={15} className="text-success" aria-hidden="true" />
                {r.localOnly}
              </span>
              <span>·</span>
              <span>{r.snapshot}</span>
            </div>
          </div>
        </div>
      </section>

      <div className="page-container">
        <div className="lg:grid lg:grid-cols-12 lg:gap-12">
          <aside className="hidden lg:col-span-3 lg:block">
            <nav aria-label={r.navAria} className="sticky top-20 py-10">
              <p className="text-[12px] font-medium text-muted-foreground">
                {r.marketplaces}
              </p>
              <ul className="mt-3 space-y-1">
                {PLATFORM_ORDER.map((platform) => (
                  <li key={platform}>
                    <a
                      href={`#${platform}`}
                      className="flex items-center justify-between rounded-lg px-3 py-2 text-[13px] text-ink-secondary transition-colors hover:bg-[var(--hover-fill)] hover:text-foreground"
                    >
                      <span className="inline-flex items-center gap-2">
                        <PlatformIcon platform={platform} size={15} />
                        <span>{PLATFORM_META[platform].label}</span>
                      </span>
                      <span className="font-mono text-[12px] text-muted-foreground">
                        {RULE_SETS[platform].rules.length}
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
              <p className="mt-8 text-[12px] leading-relaxed text-muted-foreground">
                {r.note}
              </p>
              <Button asChild variant="primary" size="sm" className="mt-5 rounded-full">
                <Link href={href("/lint")}>
                  {t.common.runCheck}
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </Button>
            </nav>
          </aside>

          <div className="min-w-0 py-10 lg:col-span-9">
            {PLATFORM_ORDER.map((platform) => {
              const set = RULE_SETS[platform];
              const errorCount = set.rules.filter((rule) => rule.severity === "error").length;
              const notes = platformNotes(locale, platform, set.notes);

              return (
                <section
                  key={platform}
                  id={platform}
                  className="scroll-mt-20 border-b border-border pb-12 pt-10 first:pt-0 last:border-b-0 last:pb-0"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-3">
                        <span
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border"
                          style={{
                            backgroundColor: PLATFORM_META[platform].tintBg,
                            borderColor: PLATFORM_META[platform].tintBorder,
                          }}
                        >
                          <PlatformIcon platform={platform} size={18} />
                        </span>
                        <h2 className="text-[22px] font-medium tracking-[-0.02em] text-foreground">
                          <Link
                            href={href(`/rules/${PLATFORM_SEO_PROFILES[platform].slug}`)}
                            className="hover:underline"
                          >
                            {set.label}
                          </Link>
                        </h2>
                        <span className="font-mono text-[12px] text-muted-foreground">
                          v{set.version}
                        </span>
                        <a
                          href={PLATFORM_META[platform].sourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-[12px] font-medium text-foreground transition-colors hover:bg-accent"
                        >
                          <span>{locale === "zh" ? "官方原文档" : "Official policy"}</span>
                          <ArrowUpRight size={13} aria-hidden="true" />
                        </a>
                      </div>
                      {notes ? (
                        <p className="mt-2 max-w-[64ch] text-[14px] leading-relaxed text-ink-secondary">
                          {notes}
                        </p>
                      ) : null}
                    </div>
                    <p className="shrink-0 font-mono text-[12px] text-muted-foreground">
                      {r.checksHard(set.rules.length, errorCount)}
                    </p>
                  </div>

                  <div className="mt-6 hidden overflow-hidden rounded-2xl border border-border md:block">
                    <table className="w-full border-collapse text-left">
                      <thead>
                        <tr className="border-b border-border bg-secondary">
                          <th
                            scope="col"
                            className="px-4 py-3 text-[12px] font-medium text-muted-foreground"
                          >
                            {r.colCheck}
                          </th>
                          <th
                            scope="col"
                            className="w-[120px] px-4 py-3 text-[12px] font-medium text-muted-foreground"
                          >
                            {r.colApplies}
                          </th>
                          <th
                            scope="col"
                            className="w-[110px] px-4 py-3 text-[12px] font-medium text-muted-foreground"
                          >
                            {r.colLayer}
                          </th>
                          <th
                            scope="col"
                            className="w-[110px] px-4 py-3 text-[12px] font-medium text-muted-foreground"
                          >
                            {r.colSeverity}
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {set.rules.map((rule) => {
                          const policy = rulePolicyText(locale, platform, rule.id);
                          return (
                            <tr
                              key={rule.id}
                              className="border-b border-border align-top transition-colors last:border-b-0 hover:bg-[var(--hover-fill)]"
                            >
                              <td className="px-4 py-3.5">
                                <p className="font-mono text-[12px] text-muted-foreground">
                                  {rule.id}
                                </p>
                                <p className="mt-1 text-[14px] font-medium text-foreground">
                                  {ruleTitle(locale, platform, rule)}
                                </p>
                                {policy ? (
                                  <p className="mt-1 max-w-[62ch] text-[13px] leading-relaxed text-ink-secondary">
                                    {policy}
                                  </p>
                                ) : null}
                              </td>
                              <td className="px-4 py-3.5 text-[13px] text-ink-secondary">
                                {slotLabel(rule)}
                              </td>
                              <td className="px-4 py-3.5 font-mono text-[12px] text-muted-foreground">
                                {r.layers[rule.layer] ?? rule.layer}
                              </td>
                              <td className="px-4 py-3.5">
                                <SeverityBadge severity={rule.severity} />
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  <ul className="mt-5 space-y-3 md:hidden">
                    {set.rules.map((rule) => {
                      const policy = rulePolicyText(locale, platform, rule.id);
                      return (
                        <li
                          key={rule.id}
                          className="rounded-xl bg-secondary p-4"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className="font-mono text-[12px] text-muted-foreground">
                                {rule.id}
                              </p>
                              <p className="mt-1 text-[14px] font-medium text-foreground">
                                {ruleTitle(locale, platform, rule)}
                              </p>
                            </div>
                            <SeverityBadge severity={rule.severity} />
                          </div>
                          {policy ? (
                            <p className="mt-2 text-[13px] leading-relaxed text-ink-secondary">
                              {policy}
                            </p>
                          ) : null}
                          <p className="mt-2 font-mono text-[12px] text-muted-foreground">
                            {slotLabel(rule)} · {r.layers[rule.layer] ?? rule.layer}
                          </p>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              );
            })}
          </div>
        </div>
      </div>

      <SiteFooter />
    </>
  );
}
