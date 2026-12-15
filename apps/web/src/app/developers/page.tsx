import type { Metadata } from "next";
import { EcosystemPageContent } from "@/components/ecosystem/ecosystem-page";
import { DEFAULT_OG_IMAGE } from "@/lib/seo";

export const metadata: Metadata = {
  title: "For Agents · CLI, MCP Server & Agent Skill · SKULint",
  description:
    "Give Claude Code, Codex, Cursor, Gemini CLI, or Antigravity a local product-image compliance QA engine via Agent Skill, stdio MCP Server (@skulint/mcp-server), and CLI (@skulint/cli).",
  alternates: {
    canonical: "/developers",
    languages: {
      en: "/developers",
      "zh-CN": "/zh/developers",
      "x-default": "/developers",
    },
  },
  openGraph: {
    title: "For Agents · CLI, MCP Server & Agent Skill · SKULint",
    description:
      "One command to connect SKULint to Claude Code, Codex, Cursor, and 40+ AI agents. 100% local product-image QA across Amazon, TikTok Shop, Walmart, GMC, and Etsy.",
    url: "/developers",
    images: [DEFAULT_OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: "For Agents · SKULint CLI, MCP Server & Agent Skill",
    description:
      "Give your AI agent a local 5-marketplace product-image compliance QA engine.",
    images: [DEFAULT_OG_IMAGE.url],
  },
};

export default function DevelopersPage() {
  return <EcosystemPageContent />;
}
