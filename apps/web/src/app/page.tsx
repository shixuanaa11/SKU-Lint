import type { Metadata } from "next";
import { HomeOverview } from "@/components/landing/home-overview";
import { JsonLd } from "@/components/seo/json-ld";
import { SiteFooter } from "@/components/site-footer";
import { DEFAULT_OG_IMAGE, SITE_URL, buildHomeFaqJsonLd } from "@/lib/seo";

export const metadata: Metadata = {
  title: {
    absolute:
      "SKU-Lint | Free Open-Source Product Image Checker for Amazon, TikTok Shop, Walmart, Google Merchant (GMC) & Etsy",
  },
  description:
    "SKU-Lint is a free, open-source e-commerce product image checker for 5 marketplaces: Amazon, TikTok Shop, Walmart, Google Merchant (GMC), and Etsy.",
  alternates: {
    canonical: "/",
    languages: {
      en: "/",
      "zh-CN": "/zh",
      "x-default": "/",
    },
  },
  openGraph: {
    title:
      "SKU-Lint | Free Open-Source Product Image Checker for Amazon, TikTok Shop, Walmart, Google Merchant (GMC) & Etsy",
    description:
      "SKU-Lint is a free, open-source e-commerce product image checker for 5 marketplaces: Amazon, TikTok Shop, Walmart, Google Merchant (GMC), and Etsy.",
    url: SITE_URL,
    siteName: "SKU-Lint",
    locale: "en_US",
    alternateLocale: ["zh_CN"],
    type: "website",
    images: [DEFAULT_OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title:
      "SKU-Lint | Free Open-Source Product Image Checker for Amazon, TikTok Shop, Walmart, Google Merchant (GMC) & Etsy",
    description:
      "SKU-Lint is a free, open-source e-commerce product image checker for 5 marketplaces: Amazon, TikTok Shop, Walmart, Google Merchant (GMC), and Etsy.",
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
