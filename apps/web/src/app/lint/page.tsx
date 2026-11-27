import type { Metadata } from "next";
import { HeroWorkbench } from "@/components/workbench/hero-workbench";
import { SiteFooter } from "@/components/site-footer";

export const metadata: Metadata = {
  title: "Workbench",
  description:
    "Run local product image compliance checks against Amazon, TikTok Shop, Walmart, Google Merchant and Etsy rules in SKULint.",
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
