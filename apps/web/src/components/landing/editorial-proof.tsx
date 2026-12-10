"use client";

import Link from "next/link";
import { Aperture, ArrowRight, ArrowUpRight, LockKeyhole } from "lucide-react";
import { PLATFORM_ORDER, RULE_SETS } from "@skulint/core";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { useI18n } from "@/lib/i18n/provider";
import { ruleTitle } from "@/lib/i18n/rules";
import { UI_COPY } from "@/lib/i18n/ui";
import { PLATFORM_META } from "@/lib/platforms";
import { PLATFORM_SEO_PROFILES } from "@/lib/seo";
import { PlatformIcon } from "@/components/brand/platform-icon";
import { DevTerminalTabs } from "./dev-terminal-tabs";

const repository = "https://github.com/shixuanaa11/SKU-Lint";

const selectedRules = {
  amazon: ["px_pure_white", "px_fill_ratio", "fmt_resolution"],
  tiktok_shop: ["px_pure_white", "fmt_resolution", "fmt_filesize"],
  walmart: ["px_pure_white", "px_edge_touch", "fmt_filesize"],
  gmc: ["fmt_resolution", "px_fill_ratio", "fmt_filesize"],
  etsy: ["fmt_resolution", "fmt_file_format", "fmt_filesize"],
};

export function EditorialProof() {
  const { locale } = useI18n();
  const copy = UI_COPY[locale].landing;
  const gmcResolution = RULE_SETS.gmc.rules.find((rule) => rule.check === "resolution");

  return (
    <div className="page-container">
      <section className="section-block" id="compliance" aria-labelledby="compliance-title">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="compliance-title" className="section-title">
              {copy.rulesTitle}
            </h2>
            <p className="mt-2 text-[14px] text-ink-secondary">{copy.rulesSub}</p>
          </div>
          <Link
            href="/rules"
            className="inline-flex items-center gap-1.5 text-[14px] font-medium text-foreground transition-opacity hover:opacity-75"
          >
            {copy.viewRulebook} <ArrowUpRight size={15} />
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {PLATFORM_ORDER.map((platform) => {
            const meta = PLATFORM_META[platform];
            return (
              <div
                key={platform}
                className="glass-panel group relative flex flex-col overflow-hidden rounded-2xl p-5 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5"
              >
                {/* Top Hairline Brand Accent */}
                <span
                  aria-hidden="true"
                  style={{ backgroundImage: meta.topAccentGradient }}
                  className="pointer-events-none absolute inset-x-0 top-0 h-[2px] opacity-45 transition-opacity duration-300 group-hover:opacity-100"
                />

                {/* Subtle Corner Watermark Icon */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-3 -right-3 opacity-[0.055] transition-all duration-300 ease-out group-hover:scale-105 group-hover:opacity-[0.1]"
                >
                  <PlatformIcon platform={platform} size={76} />
                </div>

                <div className="relative z-10 flex items-center gap-2.5">
                  <span
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border backdrop-blur-md transition-transform duration-300 group-hover:scale-105"
                    style={{
                      backgroundColor: meta.tintBg,
                      borderColor: meta.tintBorder,
                    }}
                  >
                    <PlatformIcon platform={platform} size={16} />
                  </span>
                  <h3 className="text-[15px] font-medium text-foreground">
                    <Link
                      href={`/rules/${PLATFORM_SEO_PROFILES[platform].slug}`}
                      className="hover:underline"
                    >
                      {platform === "gmc" ? "GMC 2027" : RULE_SETS[platform].label}
                    </Link>
                  </h3>
                </div>
                <ul className="relative z-10 mt-4 flex-1 space-y-2.5 text-[13px] leading-relaxed text-ink-secondary">
                  {selectedRules[platform].map((id) => {
                    const rule = RULE_SETS[platform].rules.find((item) => item.id === id);
                    return rule ? (
                      <li key={id}>{ruleTitle(locale, platform, rule)}</li>
                    ) : null;
                  })}
                </ul>
                <div className="relative z-10 mt-5 flex items-center justify-between gap-2 pt-2">
                  <p className="font-mono text-[12px] text-muted-foreground">
                    {platform === "gmc"
                      ? copy.effective(String(gmcResolution?.params.deadline))
                      : `v${RULE_SETS[platform].version}`}
                  </p>
                  <a
                    href={meta.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`${RULE_SETS[platform].label} official policy`}
                    className="inline-flex items-center gap-1 text-[12px] font-medium text-ink-secondary transition-colors hover:text-foreground"
                  >
                    <span>{locale === "zh" ? "官方文档" : "Docs"}</span>
                    <ArrowUpRight size={13} aria-hidden="true" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>

        <p
          id="privacy"
          className="mt-6 flex items-center gap-2 text-[13px] text-muted-foreground"
        >
          <LockKeyhole size={14} />
          {copy.privacyLine}
        </p>
      </section>

      <section
        className="section-block grid items-center gap-10 md:grid-cols-[0.85fr_1.15fr] md:gap-16"
        id="interfaces"
      >
        <div>
          <h2 className="section-title">{copy.interfacesTitle}</h2>
          <p className="mt-4 max-w-md text-[14px] leading-relaxed text-ink-secondary">
            {copy.interfacesBody}
          </p>
          <p className="mt-3 text-[13px] text-muted-foreground">{copy.interfacesNote}</p>
          <a
            href={`${repository}/tree/main/packages/core`}
            target="_blank"
            rel="noreferrer"
            className="mt-6 inline-flex items-center gap-1.5 text-[14px] font-medium text-foreground transition-opacity hover:opacity-75"
          >
            {copy.exploreEngine} <ArrowRight size={15} />
          </a>
        </div>
        <DevTerminalTabs />
      </section>

      <section className="section-block pb-12" id="faq">
        <div className="grid gap-10 md:grid-cols-[0.8fr_1.2fr] md:gap-16">
          <div>
            <h2 className="section-title">{copy.faqTitle}</h2>
            <p className="mt-2 text-[14px] text-ink-secondary">{copy.faqSub}</p>
          </div>
          <Accordion type="single" collapsible className="border-t border-border">
            {copy.faqs.map((item) => (
              <AccordionItem key={item.id} value={item.id}>
                <AccordionTrigger className="py-5 text-[14px] font-medium text-foreground">
                  {item.q}
                </AccordionTrigger>
                <AccordionContent className="text-[14px] leading-relaxed text-ink-secondary">
                  {typeof item.a === "function"
                    ? item.a(
                        String(gmcResolution?.params.errorBelow),
                        String(gmcResolution?.params.deadline),
                      )
                    : item.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>

        <footer className="mt-16 flex flex-wrap items-center justify-between gap-5 border-t border-border py-8 text-[13px] text-muted-foreground">
          <Link
            href="/"
            className="flex items-center gap-2 text-[15px] font-medium tracking-[-0.02em] text-foreground"
          >
            <Aperture size={18} strokeWidth={1.8} />
            <span>SKULint</span>
          </Link>
          <span>{copy.footer.copyright}</span>
          <div className="flex gap-6">
            <a href={repository} target="_blank" rel="noreferrer" className="hover:text-foreground">
              GitHub
            </a>
            <Link href="/rules" className="hover:text-foreground">
              {copy.footer.rules}
            </Link>
            <a href="#privacy" className="hover:text-foreground">
              {copy.footer.privacy}
            </a>
            <a
              href={`${repository}/blob/main/LICENSE`}
              target="_blank"
              rel="noreferrer"
              className="hover:text-foreground"
            >
              {copy.footer.license}
            </a>
          </div>
        </footer>
      </section>
    </div>
  );
}
