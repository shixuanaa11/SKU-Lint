import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowUpRight, ShieldCheck } from "lucide-react";
import { PLATFORM_ORDER, RULE_SETS, type RuleDefinition } from "@skulint/core";
import { PlatformIcon } from "@/components/brand/platform-icon";
import { JsonLd } from "@/components/seo/json-ld";
import { SeverityBadge } from "@/components/severity-badge";
import { SiteFooter } from "@/components/site-footer";
import { PLATFORM_META } from "@/lib/platforms";
import {
  DEFAULT_OG_IMAGE,
  PLATFORM_SEO_PROFILES,
  buildPlatformRuleJsonLd,
  getPlatformBySlug,
  platformUrl,
} from "@/lib/seo";

interface PlatformRulePageProps {
  params: Promise<{ platform: string }>;
}

export function generateStaticParams() {
  return PLATFORM_ORDER.map((id) => ({
    platform: PLATFORM_SEO_PROFILES[id].slug,
  }));
}

export async function generateMetadata({ params }: PlatformRulePageProps): Promise<Metadata> {
  const { platform: slug } = await params;
  const platformId = getPlatformBySlug(slug);
  if (!platformId) return {};

  const profile = PLATFORM_SEO_PROFILES[platformId];
  const canonicalPath = `/rules/${profile.slug}`;

  return {
    title: profile.title,
    description: profile.description,
    keywords: profile.keywords,
    alternates: {
      canonical: canonicalPath,
      languages: {
        en: canonicalPath,
        "zh-CN": `/zh${canonicalPath}`,
        "x-default": canonicalPath,
      },
    },
    openGraph: {
      title: `${profile.title} · SKULint`,
      description: profile.description,
      url: platformUrl(platformId),
      type: "article",
      images: [DEFAULT_OG_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title: `${profile.title} · SKULint`,
      description: profile.description,
      images: [DEFAULT_OG_IMAGE.url],
    },
  };
}

function formatRuleParams(rule: RuleDefinition): string {
  const entries = Object.entries(rule.params ?? {});
  if (entries.length === 0) return "Deterministic check";
  return entries
    .map(([key, value]) => `${key}: ${typeof value === "string" ? value : JSON.stringify(value)}`)
    .join(" · ");
}

function formatSlot(slots: RuleDefinition["slots"]): string {
  if (slots.length === 2) return "Main & Secondary";
  return slots[0] === "main" ? "Main image" : "Secondary";
}

export default async function PlatformRulePage({ params }: PlatformRulePageProps) {
  const { platform: slug } = await params;
  const platformId = getPlatformBySlug(slug);
  if (!platformId) notFound();

  const profile = PLATFORM_SEO_PROFILES[platformId];
  const ruleSet = RULE_SETS[platformId];
  const meta = PLATFORM_META[platformId];
  const errorCount = ruleSet.rules.filter((r) => r.severity === "error").length;
  const otherPlatforms = PLATFORM_ORDER.filter((id) => id !== platformId);

  return (
    <>
      <JsonLd data={buildPlatformRuleJsonLd(platformId)} />

      <article>
        <section className="border-b border-border">
          <div className="page-container pb-10 pt-10 lg:pb-14 lg:pt-14">
            <nav
              aria-label="Breadcrumb"
              className="mb-6 flex flex-wrap items-center gap-2 text-[13px] text-muted-foreground"
            >
              <Link href="/" className="hover:text-foreground">
                SKULint
              </Link>
              <span>/</span>
              <Link href="/rules" className="hover:text-foreground">
                Rulebook
              </Link>
              <span>/</span>
              <span className="text-foreground">{ruleSet.label}</span>
            </nav>

            <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-3xl">
                <div className="mb-3 flex flex-wrap items-center gap-3">
                  <span
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
                    style={{
                      backgroundColor: meta.tintBg,
                      borderColor: meta.tintBorder,
                    }}
                  >
                    <PlatformIcon platform={platformId} size={20} />
                  </span>
                  <span className="font-mono text-[12px] text-muted-foreground">
                    v{ruleSet.version} · {ruleSet.rules.length} deterministic rules ({errorCount}{" "}
                    blocking)
                  </span>
                </div>
                <h1 className="text-[28px] font-medium leading-[1.18] tracking-[-0.025em] text-foreground sm:text-[36px]">
                  {profile.headline}
                </h1>
                <p className="mt-4 text-[15px] leading-relaxed text-ink-secondary">
                  {profile.summary}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href="/lint"
                  className="inline-flex items-center gap-2 rounded-full bg-foreground px-5 py-2.5 text-[13px] font-medium text-background transition-opacity hover:opacity-85"
                >
                  <span>Check {ruleSet.label} Image</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
                <a
                  href={meta.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary px-4 py-2.5 text-[13px] font-medium text-foreground transition-colors hover:bg-accent"
                >
                  <span>Official Policy</span>
                  <ArrowUpRight size={14} aria-hidden="true" />
                </a>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-4 text-[13px] text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck size={15} className="text-success" aria-hidden="true" />
                100% local in-browser verification · Zero image uploads
              </span>
              <span>·</span>
              <span>Source: {meta.sourceDomain}</span>
            </div>
          </div>
        </section>

        <div className="page-container py-12">
          <section aria-labelledby="rules-table-heading">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2
                  id="rules-table-heading"
                  className="text-[22px] font-medium tracking-[-0.02em] text-foreground"
                >
                  {ruleSet.label} Deterministic Image Rules ({ruleSet.rules.length})
                </h2>
                <p className="mt-1 text-[14px] text-ink-secondary">
                  Exact thresholds enforced by SKULint&apos;s open-source{" "}
                  <code className="font-mono text-[13px]">@skulint/core</code> engine.
                </p>
              </div>
              <Link
                href="/rules"
                className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-secondary hover:text-foreground"
              >
                <ArrowLeft size={14} aria-hidden="true" />
                <span>All 5 Marketplaces</span>
              </Link>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-border">
              <table className="w-full min-w-[680px] border-collapse text-left text-[13px]">
                <thead className="border-b border-border bg-secondary/40 text-[12px] text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-medium">Rule</th>
                    <th className="px-4 py-3 font-medium">Severity</th>
                    <th className="px-4 py-3 font-medium">Slot</th>
                    <th className="px-4 py-3 font-medium">Layer</th>
                    <th className="px-4 py-3 font-medium">Threshold / Policy</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {ruleSet.rules.map((rule) => (
                    <tr key={rule.id} className="align-top">
                      <td className="px-4 py-4">
                        <div className="font-medium text-foreground">{rule.title}</div>
                        <div className="mt-1 font-mono text-[11px] text-muted-foreground">
                          {rule.id}
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <SeverityBadge severity={rule.severity} />
                      </td>
                      <td className="px-4 py-4 text-ink-secondary">{formatSlot(rule.slots)}</td>
                      <td className="px-4 py-4 font-mono text-[12px] text-muted-foreground">
                        {rule.layer}
                      </td>
                      <td className="px-4 py-4">
                        <div className="font-mono text-[12px] text-foreground">
                          {formatRuleParams(rule)}
                        </div>
                        {rule.policy && (
                          <p className="mt-1.5 text-[12px] leading-relaxed text-ink-secondary">
                            {rule.policy}
                          </p>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {ruleSet.notes && (
            <section className="mt-12" aria-labelledby="policy-notes-heading">
              <h2
                id="policy-notes-heading"
                className="text-[20px] font-medium tracking-[-0.02em] text-foreground"
              >
                {ruleSet.label} Policy Notes
              </h2>
              <p className="mt-4 max-w-3xl text-[14px] leading-relaxed text-ink-secondary">
                {ruleSet.notes}
              </p>
            </section>
          )}

          <section className="mt-14 border-t border-border pt-12" aria-labelledby="faq-heading">
            <h2
              id="faq-heading"
              className="text-[20px] font-medium tracking-[-0.02em] text-foreground"
            >
              Frequently Asked Questions — {ruleSet.label} Image Compliance
            </h2>
            <div className="mt-6 grid gap-5 md:grid-cols-2">
              {profile.faqs.map((item) => (
                <div key={item.question} className="glass-panel rounded-2xl p-6">
                  <h3 className="text-[15px] font-medium text-foreground">{item.question}</h3>
                  <p className="mt-2.5 text-[14px] leading-relaxed text-ink-secondary">
                    {item.answer}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section
            className="mt-14 border-t border-border pt-12"
            aria-labelledby="other-marketplaces-heading"
          >
            <h2
              id="other-marketplaces-heading"
              className="text-[18px] font-medium tracking-[-0.02em] text-foreground"
            >
              Other Marketplace Image Guides
            </h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {otherPlatforms.map((id) => {
                const otherProfile = PLATFORM_SEO_PROFILES[id];
                const otherMeta = PLATFORM_META[id];
                const otherSet = RULE_SETS[id];
                return (
                  <Link
                    key={id}
                    href={`/rules/${otherProfile.slug}`}
                    className="glass-panel group flex flex-col justify-between rounded-2xl p-5 transition-transform duration-200 hover:-translate-y-0.5"
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border"
                        style={{
                          backgroundColor: otherMeta.tintBg,
                          borderColor: otherMeta.tintBorder,
                        }}
                      >
                        <PlatformIcon platform={id} size={16} />
                      </span>
                      <span className="text-[14px] font-medium text-foreground">
                        {otherSet.label}
                      </span>
                    </div>
                    <p className="mt-3 text-[12px] leading-relaxed text-ink-secondary">
                      {otherSet.rules.length} deterministic rules · v{otherSet.version}
                    </p>
                  </Link>
                );
              })}
            </div>
          </section>
        </div>
      </article>

      <SiteFooter />
    </>
  );
}
