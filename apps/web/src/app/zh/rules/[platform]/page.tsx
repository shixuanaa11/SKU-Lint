import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowUpRight, ShieldCheck } from "lucide-react";
import { PLATFORM_ORDER, RULE_SETS, type PlatformId, type RuleDefinition } from "@skulint/core";
import { PlatformIcon } from "@/components/brand/platform-icon";
import { JsonLd } from "@/components/seo/json-ld";
import { SeverityBadge } from "@/components/severity-badge";
import { SiteFooter } from "@/components/site-footer";
import { platformNotes, rulePolicyText, ruleTitle } from "@/lib/i18n/rules";
import { PLATFORM_META } from "@/lib/platforms";
import {
  DEFAULT_OG_IMAGE,
  PLATFORM_SEO_PROFILES,
  SITE_URL,
  buildPlatformRuleJsonLd,
  getPlatformBySlug,
} from "@/lib/seo";

const ZH_PLATFORM_NAMES: Record<PlatformId, string> = {
  amazon: "亚马逊（Amazon）",
  tiktok_shop: "TikTok Shop",
  walmart: "沃尔玛（Walmart）",
  gmc: "Google Merchant（GMC）",
  etsy: "Etsy",
};

interface ZhPlatformRulePageProps {
  params: Promise<{ platform: string }>;
}

export function generateStaticParams() {
  return PLATFORM_ORDER.map((id) => ({
    platform: PLATFORM_SEO_PROFILES[id].slug,
  }));
}

export async function generateMetadata({ params }: ZhPlatformRulePageProps): Promise<Metadata> {
  const { platform: slug } = await params;
  const platformId = getPlatformBySlug(slug);
  if (!platformId) return {};

  const zhName = ZH_PLATFORM_NAMES[platformId];
  const ruleSet = RULE_SETS[platformId];
  const enPath = `/rules/${slug}`;
  const zhPath = `/zh/rules/${slug}`;
  const title = `${zhName} 2026 商品主图规范与合规检测工具`;
  const description = `免费本地检测 ${zhName} 商品图是否符合 2026 官方要求（共 ${ruleSet.rules.length} 条确定性规则），支持纯白底 RGB 255 热力图、占比边距与一键修复。`;

  return {
    title,
    description,
    alternates: {
      canonical: zhPath,
      languages: {
        en: enPath,
        "zh-CN": zhPath,
        "x-default": enPath,
      },
    },
    openGraph: {
      title: `${title} | SKU-Lint`,
      description,
      url: `${SITE_URL}${zhPath}`,
      locale: "zh_CN",
      alternateLocale: ["en_US"],
      type: "article",
      images: [DEFAULT_OG_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | SKU-Lint`,
      description,
      images: [DEFAULT_OG_IMAGE.url],
    },
  };
}

function formatRuleParams(rule: RuleDefinition): string {
  const entries = Object.entries(rule.params ?? {});
  if (entries.length === 0) return "确定性校验";
  return entries
    .map(([key, value]) => `${key}: ${typeof value === "string" ? value : JSON.stringify(value)}`)
    .join(" · ");
}

function formatSlotZh(slots: RuleDefinition["slots"]): string {
  if (slots.length === 2) return "主图与附图";
  return slots[0] === "main" ? "主图" : "附图";
}

export default async function ZhPlatformRulePage({ params }: ZhPlatformRulePageProps) {
  const { platform: slug } = await params;
  const platformId = getPlatformBySlug(slug);
  if (!platformId) notFound();

  const zhName = ZH_PLATFORM_NAMES[platformId];
  const ruleSet = RULE_SETS[platformId];
  const meta = PLATFORM_META[platformId];
  const errorCount = ruleSet.rules.filter((r) => r.severity === "error").length;
  const otherPlatforms = PLATFORM_ORDER.filter((id) => id !== platformId);
  const notes = platformNotes("zh", platformId, ruleSet.notes);

  return (
    <>
      <JsonLd data={buildPlatformRuleJsonLd(platformId)} />

      <article>
        <section className="border-b border-border">
          <div className="page-container pb-10 pt-10 lg:pb-14 lg:pt-14">
            <nav
              aria-label="面包屑导航"
              className="mb-6 flex flex-wrap items-center gap-2 text-[13px] text-muted-foreground"
            >
              <Link href="/zh" className="hover:text-foreground">
                首页
              </Link>
              <span>/</span>
              <Link href="/zh/rules" className="hover:text-foreground">
                规则库
              </Link>
              <span>/</span>
              <span className="text-foreground">{zhName}</span>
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
                    v{ruleSet.version} · {ruleSet.rules.length} 条确定性规则（{errorCount} 条阻断项）
                  </span>
                </div>
                <h1 className="text-[28px] font-medium leading-[1.2] tracking-[-0.025em] text-foreground sm:text-[36px]">
                  {zhName} 2026 商品图合规要求与检测指南
                </h1>
                {notes && (
                  <p className="mt-4 text-[15px] leading-relaxed text-ink-secondary">{notes}</p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href="/zh/lint"
                  className="inline-flex items-center gap-2 rounded-full bg-foreground px-5 py-2.5 text-[13px] font-medium text-background transition-opacity hover:opacity-85"
                >
                  <span>检测 {ruleSet.label} 商品图</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
                <a
                  href={meta.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary px-4 py-2.5 text-[13px] font-medium text-foreground transition-colors hover:bg-accent"
                >
                  <span>官方政策原文</span>
                  <ArrowUpRight size={14} aria-hidden="true" />
                </a>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-4 text-[13px] text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck size={15} className="text-success" aria-hidden="true" />
                100% 本地浏览器检测 · 零图片上传
              </span>
              <span>·</span>
              <span>官方来源：{meta.sourceDomain}</span>
            </div>
          </div>
        </section>

        <div className="page-container py-12">
          <section aria-labelledby="zh-rules-table-heading">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2
                  id="zh-rules-table-heading"
                  className="text-[22px] font-medium tracking-[-0.02em] text-foreground"
                >
                  {zhName} 确定性规则明细（{ruleSet.rules.length} 条）
                </h2>
                <p className="mt-1 text-[14px] text-ink-secondary">
                  由开源引擎 <code className="font-mono text-[13px]">@skulint/core</code>{" "}
                  直接执行的精确阈值。
                </p>
              </div>
              <Link
                href="/zh/rules"
                className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-secondary hover:text-foreground"
              >
                <ArrowLeft size={14} aria-hidden="true" />
                <span>返回全部 5 大平台</span>
              </Link>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-border">
              <table className="w-full min-w-[680px] border-collapse text-left text-[13px]">
                <thead className="border-b border-border bg-secondary/40 text-[12px] text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-medium">规则项</th>
                    <th className="px-4 py-3 font-medium">级别</th>
                    <th className="px-4 py-3 font-medium">适用槽位</th>
                    <th className="px-4 py-3 font-medium">检测层</th>
                    <th className="px-4 py-3 font-medium">阈值与说明</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {ruleSet.rules.map((rule) => {
                    const policyText = rulePolicyText("zh", platformId, rule.id);
                    return (
                      <tr key={rule.id} className="align-top">
                        <td className="px-4 py-4">
                          <div className="font-medium text-foreground">
                            {ruleTitle("zh", platformId, rule)}
                          </div>
                          <div className="mt-1 font-mono text-[11px] text-muted-foreground">
                            {rule.id}
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <SeverityBadge severity={rule.severity} />
                        </td>
                        <td className="px-4 py-4 text-ink-secondary">{formatSlotZh(rule.slots)}</td>
                        <td className="px-4 py-4 font-mono text-[12px] text-muted-foreground">
                          {rule.layer}
                        </td>
                        <td className="px-4 py-4">
                          <div className="font-mono text-[12px] text-foreground">
                            {formatRuleParams(rule)}
                          </div>
                          {policyText && (
                            <p className="mt-1.5 text-[12px] leading-relaxed text-ink-secondary">
                              {policyText}
                            </p>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <section
            className="mt-14 border-t border-border pt-12"
            aria-labelledby="zh-other-marketplaces-heading"
          >
            <h2
              id="zh-other-marketplaces-heading"
              className="text-[18px] font-medium tracking-[-0.02em] text-foreground"
            >
              其他平台商品图合规指南
            </h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {otherPlatforms.map((id) => {
                const otherProfile = PLATFORM_SEO_PROFILES[id];
                const otherMeta = PLATFORM_META[id];
                const otherSet = RULE_SETS[id];
                return (
                  <Link
                    key={id}
                    href={`/zh/rules/${otherProfile.slug}`}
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
                        {ZH_PLATFORM_NAMES[id]}
                      </span>
                    </div>
                    <p className="mt-3 text-[12px] leading-relaxed text-ink-secondary">
                      {otherSet.rules.length} 条规则 · v{otherSet.version}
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
