"use client";

import { useState } from "react";
import Link from "next/link";
import { Aperture } from "lucide-react";
import { CustomWorkflowModal } from "@/components/brand/custom-workflow-modal";
import { useI18n } from "@/lib/i18n/provider";
import { UI_COPY } from "@/lib/i18n/ui";

const repository = "https://github.com/shixuanaa11/SKU-Lint";

export function SiteFooter() {
  const { locale } = useI18n();
  const copy = UI_COPY[locale].landing.footer;
  const [customOpen, setCustomOpen] = useState(false);

  return (
    <footer className="border-t border-border">
      <div className="page-container flex flex-wrap items-center justify-between gap-5 py-8 text-[13px] text-muted-foreground">
        <Link
          href="/"
          className="flex items-center gap-2 text-[15px] font-medium tracking-[-0.02em] text-foreground"
        >
          <Aperture size={18} strokeWidth={1.8} />
          <span>SKULint</span>
        </Link>
        <span>{copy.copyright}</span>
        <div className="flex flex-wrap gap-6">
          <button
            type="button"
            onClick={() => setCustomOpen(true)}
            className="cursor-pointer font-medium text-foreground hover:opacity-75"
          >
            {copy.custom}
          </button>
          <a href={repository} target="_blank" rel="noreferrer" className="hover:text-foreground">
            GitHub
          </a>
          <Link href="/rules" className="hover:text-foreground">
            {copy.rules}
          </Link>
          <Link href="/zh" className="hover:text-foreground">
            中文版
          </Link>
          <a href="/llms.txt" className="hover:text-foreground">
            llms.txt
          </a>
          <Link href="/#privacy" className="hover:text-foreground">
            {copy.privacy}
          </Link>
          <a
            href={`${repository}/blob/main/LICENSE`}
            target="_blank"
            rel="noreferrer"
            className="hover:text-foreground"
          >
            {copy.license}
          </a>
        </div>
      </div>
      <CustomWorkflowModal open={customOpen} onOpenChange={setCustomOpen} />
    </footer>
  );
}
