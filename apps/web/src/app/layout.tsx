import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { SiteChrome } from "@/components/brand/site-chrome";
import { I18nProvider } from "@/lib/i18n/provider";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist", display: "swap" });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono", display: "swap" });

export const metadata: Metadata = {
  title: {
    default: "SKULint — Pre-Flight QA for Product Images",
    template: "%s · SKULint",
  },
  description:
    "Check product photos against 2026 Amazon, TikTok Shop, Walmart, Google Merchant and Etsy image rules. Runs 100% in your browser.",
  applicationName: "SKULint",
  authors: [{ name: "SKULint" }],
  keywords: [
    "product image compliance",
    "Amazon image requirements",
    "TikTok Shop image rules",
    "ecommerce listing QA",
    "XMP AI disclosure",
  ],
  openGraph: {
    title: "SKULint: pre-flight compliance for product images",
    description:
      "Catch white background, margin and disclosure failures before marketplace machine review does.",
    type: "website",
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
        <div aria-hidden="true" className="mesh-grain" />
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-secondary focus:px-3 focus:py-2 focus:text-sm focus:text-foreground focus:outline focus:outline-2 focus:outline-ring"
        >
          Skip to content
        </a>
        <I18nProvider>
          <SiteChrome />
          <main id="main" className="relative z-10 min-h-[calc(100dvh-76px)]">
            {children}
          </main>
        </I18nProvider>
      </body>
    </html>
  );
}
