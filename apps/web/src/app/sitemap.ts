import type { MetadataRoute } from "next";
import { PLATFORM_ORDER } from "@skulint/core";
import { PLATFORM_SEO_PROFILES, SITE_URL } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: SITE_URL,
      lastModified,
      changeFrequency: "weekly",
      priority: 1.0,
      alternates: {
        languages: {
          en: SITE_URL,
          "zh-CN": `${SITE_URL}/zh`,
        },
      },
    },
    {
      url: `${SITE_URL}/zh`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.95,
      alternates: {
        languages: {
          en: SITE_URL,
          "zh-CN": `${SITE_URL}/zh`,
        },
      },
    },
    {
      url: `${SITE_URL}/rules`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/lint`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.8,
    },
  ];

  const platformRoutes: MetadataRoute.Sitemap = PLATFORM_ORDER.map((platformId) => ({
    url: `${SITE_URL}/rules/${PLATFORM_SEO_PROFILES[platformId].slug}`,
    lastModified,
    changeFrequency: "weekly",
    priority: 0.85,
  }));

  return [...staticRoutes, ...platformRoutes];
}
