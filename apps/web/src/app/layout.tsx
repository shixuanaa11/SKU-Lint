import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";

const inter = localFont({
  src: "../fonts/inter-latin-wght-normal.woff2",
  variable: "--font-inter",
  display: "swap",
  weight: "100 900",
});

const jetbrains = localFont({
  src: "../fonts/jetbrains-mono-latin-wght-normal.woff2",
  variable: "--font-jetbrains",
  display: "swap",
  weight: "100 800",
});

export const metadata: Metadata = {
  title: {
    default: "SKULint: pre-flight compliance for product images",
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
      "Catch white background, margin and disclosure failures before the marketplace machine review does.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#08090A",
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrains.variable}`}>
      <body className="min-h-[100dvh] bg-canvas text-ink antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-raised focus:px-3 focus:py-2 focus:text-sm focus:text-ink focus:outline focus:outline-2 focus:outline-accent"
        >
          Skip to content
        </a>
        <SiteHeader />
        <main id="main" className="min-h-[calc(100dvh-56px)]">
          {children}
        </main>
      </body>
    </html>
  );
}
