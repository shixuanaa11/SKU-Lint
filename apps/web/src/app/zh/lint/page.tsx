import type { Metadata } from "next";
import { HeroWorkbench } from "@/components/workbench/hero-workbench";
import { SiteFooter } from "@/components/site-footer";
import { DEFAULT_OG_IMAGE, SITE_URL } from "@/lib/seo";

export const metadata: Metadata = {
  title: "商品图合规体检工作台",
  description:
    "在浏览器本地免费运行商品图合规检测、RGB 255 纯白底热力图、一键白底修复与 AI 色差防漂移对比，支持亚马逊、TikTok Shop、沃尔玛、GMC、Etsy。",
  alternates: {
    canonical: "/zh/lint",
    languages: {
      en: "/lint",
      "zh-CN": "/zh/lint",
      "x-default": "/lint",
    },
  },
  openGraph: {
    title: "商品图合规体检工作台 | SKU-Lint",
    description:
      "100% 本地浏览器运行，一次扫描亚马逊、TikTok Shop、沃尔玛、GMC 与 Etsy 五大平台图片合规规则。",
    url: `${SITE_URL}/zh/lint`,
    locale: "zh_CN",
    alternateLocale: ["en_US"],
    images: [DEFAULT_OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: "商品图合规体检工作台 | SKU-Lint",
    description:
      "100% 本地浏览器运行，支持亚马逊、TikTok Shop、沃尔玛、GMC 与 Etsy 五大平台主图合规体检与一键修复。",
    images: [DEFAULT_OG_IMAGE.url],
  },
};

export default function ZhLintPage() {
  return (
    <>
      <div className="page-container">
        <HeroWorkbench />
      </div>
      <SiteFooter />
    </>
  );
}
