import type { Metadata } from "next";
import { Workbench } from "@/components/workbench/workbench";

export const metadata: Metadata = {
  title: "Workbench",
  description:
    "Run local product image compliance checks against Amazon, TikTok Shop, Walmart, Google Merchant and Etsy rules.",
};

export default function LintPage() {
  return <Workbench />;
}
