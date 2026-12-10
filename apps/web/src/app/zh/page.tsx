import type { Metadata } from "next";
import { HomeOverview } from "@/components/landing/home-overview";
import { JsonLd } from "@/components/seo/json-ld";
import { SiteFooter } from "@/components/site-footer";
import { DEFAULT_OG_IMAGE, SITE_URL } from "@/lib/seo";

export const metadata: Metadata = {
  title: {
    absolute:
      "SKU-Lint | 开源免费的跨境商品图检测工具，支持亚马逊、TikTok Shop、沃尔玛、Google Merchant（GMC）、Etsy 等 5 个平台",
  },
  description:
    "SKU-Lint 是一个开源免费的跨境电商商品图检测工具，支持亚马逊、TikTok Shop、沃尔玛、Google Merchant（GMC）、Etsy 等 5 个平台，100% 本地浏览器运行，一键排查纯白底、占比、边距与 AI 披露合规问题。",
  alternates: {
    canonical: "/zh",
    languages: {
      en: "/",
      "zh-CN": "/zh",
      "x-default": "/",
    },
  },
  openGraph: {
    title:
      "SKU-Lint | 开源免费的跨境商品图检测工具，支持亚马逊、TikTok Shop、沃尔玛、Google Merchant（GMC）、Etsy 等 5 个平台",
    description:
      "SKU-Lint 是一个开源免费的跨境电商商品图检测工具，支持亚马逊、TikTok Shop、沃尔玛、Google Merchant（GMC）、Etsy 等 5 个平台，100% 本地运行。",
    url: `${SITE_URL}/zh`,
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

const zhHomeJsonLd = [
  {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "SKU-Lint",
    url: `${SITE_URL}/zh`,
    inLanguage: "zh-CN",
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web Browser, Node.js CLI, MCP Server",
    isAccessibleForFree: true,
    description:
      "SKU-Lint 是一个开源免费的跨境电商商品图检测工具，支持亚马逊、TikTok Shop、沃尔玛、Google Merchant（GMC）、Etsy 等 5 个平台，100% 本地浏览器运行。",
    offers: { "@type": "Offer", price: "0", priceCurrency: "CNY" },
  },
  {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: "SKULint 是什么？",
        acceptedAnswer: {
          "@type": "Answer",
          text: "SKULint 是一款开源、免费、100% 本地运行的跨境电商商品图上架前合规体检、一键修复与 AI 防漂移审计工具，支持亚马逊、TikTok Shop、沃尔玛、Google Merchant（GMC）与 Etsy 等 5 个平台。",
        },
      },
      {
        "@type": "Question",
        name: "检测商品图时，我的原图会上传到服务器吗？",
        acceptedAnswer: {
          "@type": "Answer",
          text: "不会。L1 像素分析、L1.5 本地 MediaPipe WASM 人脸/手部/重复图检测与 L2 二进制无损 XMP/IPTC 元数据写入 100% 在本地浏览器运行，零图片上传。",
        },
      },
    ],
  },
];

export default function ZhHomePage() {
  return (
    <>
      <JsonLd data={zhHomeJsonLd} />
      <HomeOverview />
      <SiteFooter />
    </>
  );
}
