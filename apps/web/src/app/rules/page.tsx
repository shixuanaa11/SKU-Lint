import type { Metadata } from "next";
import { RulesContent } from "@/components/rules/rules-content";

export const metadata: Metadata = {
  title: "Rule reference",
  description:
    "The deterministic 2026 image rules run by SKULint, grouped by marketplace with severity, slot and policy notes.",
};

export default function RulesPage() {
  return <RulesContent />;
}
