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
    default: "SKULint — Free Pre-Flight Compliance Checker for E-Commerce Product Images",
    template: "%s · SKULint",
  },
  description:
    "Check and auto-fix product photos against 2026 Amazon, TikTok Shop, Walmart, Google Merchant Center (GMC), and Etsy image rules. Pure-white RGB 255 heatmap, 85% fill, MediaPipe face/hand checks, AI drift diff, and lossless XMP disclosure — 100% locally in your browser.",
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
    title: "SKULint — Pre-Flight Compliance & Auto-Fix for Product Images",
    description:
      "Catch RGB 254 off-white backgrounds, margin violations, cutout halos, AI color drift, and missing XMP disclosure before Amazon, TikTok Shop, Walmart, GMC, or Etsy suppresses your listing.",
    url: SITE_URL,
    siteName: SITE_NAME,
    locale: "en_US",
    alternateLocale: ["zh_CN"],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "SKULint — Pre-Flight QA for E-Commerce Product Images",
    description:
      "Free local-first compliance linter & auto-fixer for Amazon, TikTok Shop, Walmart, GMC & Etsy product photos.",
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
