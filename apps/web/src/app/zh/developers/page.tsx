import type { Metadata } from "next";
import { EcosystemPageContent } from "@/components/ecosystem/ecosystem-page";
import { DEFAULT_OG_IMAGE, SITE_URL } from "@/lib/seo";

export const metadata: Metadata = {
  title: "For Agents · CLI、MCP Server 与 Agent Skill | SKU-Lint",
  description:
    "一条命令为 Claude Code、Codex、Cursor、Gemini CLI 与 Antigravity 接入本地商品图合规质检引擎：支持 Agent Skill、stdio MCP Server 与 CLI，零图片上传。",
  alternates: {
    canonical: "/zh/developers",
    languages: {
      en: "/developers",
      "zh-CN": "/zh/developers",
      "x-default": "/developers",
    },
  },
  openGraph: {
    title: "For Agents · CLI、MCP Server 与 Agent Skill | SKU-Lint",
    description:
      "一条命令接入 Claude Code、Codex、Cursor 等 40+ AI 工具，100% 本地完成五平台商品图合规体检、无损 XMP 注入与 AI 色差审计。",
    url: `${SITE_URL}/zh/developers`,
    locale: "zh_CN",
    alternateLocale: ["en_US"],
    images: [DEFAULT_OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: "For Agents · SKU-Lint CLI、MCP Server 与 Agent Skill",
    description:
      "为你的 AI Agent 装上 100% 本地的五平台商品图合规质检引擎。",
    images: [DEFAULT_OG_IMAGE.url],
  },
};

export default function ZhDevelopersPage() {
  return <EcosystemPageContent />;
}
