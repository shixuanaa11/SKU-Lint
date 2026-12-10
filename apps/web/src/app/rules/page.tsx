import type { Metadata } from "next";
import { RulesContent } from "@/components/rules/rules-content";
import { JsonLd } from "@/components/seo/json-ld";
import { DEFAULT_OG_IMAGE, buildRulesIndexJsonLd } from "@/lib/seo";

export const metadata: Metadata = {
  title: "2026 E-Commerce Product Image Compliance Rulebook",
  description:
    "Deterministic 2026 product image requirements for Amazon, TikTok Shop, Walmart, Google Merchant Center (including the 2027 500×500 rule), and Etsy — with exact thresholds and official policy citations.",
  alternates: {
    canonical: "/rules",
    languages: {
      en: "/rules",
      "zh-CN": "/zh/rules",
      "x-default": "/rules",
    },
  },
  openGraph: {
    title: "2026 Marketplace Product Image Rulebook · SKULint",
    description:
      "Exact thresholds, severity, slot rules, and official policy links for Amazon, TikTok Shop, Walmart, GMC, and Etsy.",
    url: "/rules",
    images: [DEFAULT_OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: "2026 Marketplace Product Image Rulebook · SKULint",
    description:
      "Exact thresholds, severity, slot rules, and official policy links for Amazon, TikTok Shop, Walmart, GMC, and Etsy.",
    images: [DEFAULT_OG_IMAGE.url],
  },
};

export default function RulesPage() {
  return (
    <>
      <JsonLd data={buildRulesIndexJsonLd()} />
      <RulesContent />
    </>
  );
}
