import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { SiteChrome } from "@/components/brand/site-chrome";
import { JsonLd } from "@/components/seo/json-ld";
import { I18nProvider } from "@/lib/i18n/provider";
import {
  SITE_NAME,
  SITE_URL,
  buildSoftwareApplicationJsonLd,
  buildWebSiteJsonLd,
} from "@/lib/seo";
import { Analytics } from "@vercel/analytics/next";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist", display: "swap" });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default:
      "SKU-Lint | Free Open-Source Product Image Checker for Amazon, TikTok Shop, Walmart, Google Merchant (GMC) & Etsy",
    template: "%s | SKU-Lint",
  },
  description:
    "SKU-Lint is a free, open-source e-commerce product image checker for 5 marketplaces: Amazon, TikTok Shop, Walmart, Google Merchant (GMC), and Etsy.",
  applicationName: SITE_NAME,
  authors: [{ name: SITE_NAME, url: SITE_URL }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  category: "E-Commerce Tools",
  keywords: [
    "product image compliance checker",
    "Amazon main image requirements 2026",
    "Amazon pure white background RGB 255 checker",
    "TikTok Shop image rules",
    "Walmart Silo image 2.5% margin",
    "Google Merchant Center 2027 500x500 rule",
    "Etsy listing photo requirements",
    "ecommerce listing QA",
    "AI product photo color drift CIEDE2000",
    "XMP AI disclosure metadata",
    "IPTC DigitalSourceType",
  ],
  alternates: {
    canonical: "/",
    languages: {
      en: "/",
      "zh-CN": "/zh",
      "x-default": "/",
    },
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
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
  },
  twitter: {
    card: "summary_large_image",
    title:
      "SKU-Lint | Free Open-Source Product Image Checker for Amazon, TikTok Shop, Walmart, Google Merchant (GMC) & Etsy",
    description:
      "SKU-Lint is a free, open-source e-commerce product image checker for 5 marketplaces: Amazon, TikTok Shop, Walmart, Google Merchant (GMC), and Etsy.",
  },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  colorScheme: "light dark",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${geist.variable} ${mono.variable}`}>
      <body className="min-h-[100dvh] bg-background text-foreground antialiased">
        <div aria-hidden="true" className="mesh-atmosphere">
          <div className="mesh-orb mesh-orb-1" />
          <div className="mesh-orb mesh-orb-2" />
          <div className="mesh-orb mesh-orb-3" />
        </div>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-secondary focus:px-3 focus:py-2 focus:text-sm focus:text-foreground focus:outline focus:outline-2 focus:outline-ring"
        >
          Skip to content
        </a>
        <JsonLd data={[buildWebSiteJsonLd(), buildSoftwareApplicationJsonLd()]} />
        <I18nProvider>
          <SiteChrome />
          <main id="main" className="relative z-10 min-h-[calc(100dvh-76px)]">
            {children}
          </main>
        </I18nProvider>
        <Analytics />
      </body>
    </html>
  );
}
