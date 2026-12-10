import type { Metadata } from "next";
import { HeroWorkbench } from "@/components/workbench/hero-workbench";
import { SiteFooter } from "@/components/site-footer";

export const metadata: Metadata = {
  title: "Product Image Compliance Workbench",
  description:
    "Run local product image compliance checks, pure-white RGB 255 heatmaps, AI drift diffs, and one-click auto-fixes for Amazon, TikTok Shop, Walmart, Google Merchant Center, and Etsy.",
  alternates: {
    canonical: "/lint",
  },
  openGraph: {
    title: "SKULint Workbench — Local Product Image Compliance Checker",
    description:
      "Inspect product photos locally in your browser against 2026 Amazon, TikTok Shop, Walmart, GMC, and Etsy rules.",
    url: "/lint",
  },
};

export default function LintPage() {
  return (
    <>
      <div className="page-container">
        <HeroWorkbench />
      </div>
      <SiteFooter />
    </>
  );
}
