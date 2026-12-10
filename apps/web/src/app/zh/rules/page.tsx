import type { Metadata } from "next";
import { RulesContent } from "@/components/rules/rules-content";
import { JsonLd } from "@/components/seo/json-ld";
import { DEFAULT_OG_IMAGE, SITE_URL, buildRulesIndexJsonLd } from "@/lib/seo";

export const metadata: Metadata = {
  title: "2026 五大跨境电商平台商品图合规规则库",
  description:
    "查看 SKU-Lint 内置的 2026 亚马逊、TikTok Shop、沃尔玛、Google Merchant（含 2027 年 500×500 新规）与 Etsy 商品图确定性检测阈值与官方政策原文链接。",
  alternates: {
    canonical: "/zh/rules",
    languages: {
      en: "/rules",
      "zh-CN": "/zh/rules",
      "x-default": "/rules",
    },
  },
  openGraph: {
    title: "2026 跨境电商商品图合规规则库 | SKU-Lint",
    description:
      "亚马逊、TikTok Shop、沃尔玛、GMC 与 Etsy 五大平台精确阈值、严重级别与官方文档链接汇总。",
    url: `${SITE_URL}/zh/rules`,
    locale: "zh_CN",
    alternateLocale: ["en_US"],
    images: [DEFAULT_OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: "2026 跨境电商商品图合规规则库 | SKU-Lint",
    description:
      "亚马逊、TikTok Shop、沃尔玛、GMC 与 Etsy 五大平台精确阈值与官方文档汇总。",
    images: [DEFAULT_OG_IMAGE.url],
  },
};

export default function ZhRulesPage() {
  return (
    <>
      <JsonLd data={buildRulesIndexJsonLd()} />
      <RulesContent />
    </>
  );
}
