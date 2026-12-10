import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

const AI_AND_SEARCH_CRAWLERS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-Web",
  "PerplexityBot",
  "Google-Extended",
  "Applebot-Extended",
  "Bytespider",
  "Bingbot",
  "Baiduspider",
  "Sogou web spider",
  "YisouSpider",
  "PetalBot",
  "360Spider",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/"],
      },
      ...AI_AND_SEARCH_CRAWLERS.map((userAgent) => ({
        userAgent,
        allow: ["/", "/zh", "/zh/", "/lint", "/rules", "/rules/", "/llms.txt", "/llms-full.txt"],
        disallow: ["/api/"],
      })),
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
