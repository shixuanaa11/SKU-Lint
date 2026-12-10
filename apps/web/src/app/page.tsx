import type { Metadata } from "next";
import { HomeOverview } from "@/components/landing/home-overview";
import { JsonLd } from "@/components/seo/json-ld";
import { SiteFooter } from "@/components/site-footer";
import { DEFAULT_OG_IMAGE, SITE_URL, buildHomeFaqJsonLd } from "@/lib/seo";

export const metadata: Metadata = {
  title: {
    absolute:
      "SKU-Lint | 开源免费的跨境商品图检测工具，支持亚马逊、TikTok Shop、沃尔玛、Google Merchant（GMC）、Etsy 等 5 个平台",
  },
  description:
    "SKU-Lint 是一个开源免费的跨境电商商品图检测工具，支持亚马逊、TikTok Shop、沃尔玛、Google Merchant（GMC）、Etsy 等 5 个平台，100% 本地浏览器运行，一键排查纯白底、占比、边距与 AI 披露合规问题。",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title:
      "SKU-Lint | 开源免费的跨境商品图检测工具，支持亚马逊、TikTok Shop、沃尔玛、Google Merchant（GMC）、Etsy 等 5 个平台",
    description:
      "SKU-Lint 是一个开源免费的跨境电商商品图检测工具，支持亚马逊、TikTok Shop、沃尔玛、Google Merchant（GMC）、Etsy 等 5 个平台，100% 本地运行。",
    url: SITE_URL,
    siteName: "SKU-Lint",
    locale: "zh_CN",
    alternateLocale: ["en_US"],
    type: "website",
    images: [DEFAULT_OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title:
      "SKU-Lint | 开源免费的跨境商品图检测工具，支持亚马逊、TikTok Shop、沃尔玛、Google Merchant（GMC）、Etsy 等 5 个平台",
    description:
      "支持亚马逊、TikTok Shop、沃尔玛、Google Merchant（GMC）、Etsy 等 5 个平台的开源免费跨境商品图检测工具。",
    images: [DEFAULT_OG_IMAGE.url],
  },
};

export default function HomePage() {
  return (
    <>
      <JsonLd data={buildHomeFaqJsonLd()} />
      <HomeOverview />
      <SiteFooter />
    </>
  );
}
