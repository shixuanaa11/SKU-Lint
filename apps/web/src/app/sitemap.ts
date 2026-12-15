import type { MetadataRoute } from "next";
import { PLATFORM_ORDER } from "@skulint/core";
import { PLATFORM_SEO_PROFILES, SITE_URL } from "@/lib/seo";

function pair(enPath: string, zhPath: string, priority: number): MetadataRoute.Sitemap {
  const lastModified = new Date();
  const enUrl = enPath === "/" ? SITE_URL : `${SITE_URL}${enPath}`;
  const zhUrl = `${SITE_URL}${zhPath}`;
  const alternates = {
    languages: {
      en: enUrl,
      "zh-CN": zhUrl,
    },
  };

  return [
    { url: enUrl, lastModified, changeFrequency: "weekly", priority, alternates },
    { url: zhUrl, lastModified, changeFrequency: "weekly", priority, alternates },
  ];
}

export default function sitemap(): MetadataRoute.Sitemap {
  const coreRoutes = [
    ...pair("/", "/zh", 1.0),
    ...pair("/lint", "/zh/lint", 0.95),
    ...pair("/rules", "/zh/rules", 0.9),
    ...pair("/developers", "/zh/developers", 0.85),
  ];

  const platformRoutes = PLATFORM_ORDER.flatMap((platformId) => {
    const slug = PLATFORM_SEO_PROFILES[platformId].slug;
    return pair(`/rules/${slug}`, `/zh/rules/${slug}`, 0.85);
  });

  return [...coreRoutes, ...platformRoutes];
}
