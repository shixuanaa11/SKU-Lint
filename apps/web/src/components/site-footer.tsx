"use client";

import Link from "next/link";
import { Aperture } from "lucide-react";
import { useI18n } from "@/lib/i18n/provider";
import { UI_COPY } from "@/lib/i18n/ui";

const repository = "https://github.com/shixuanaa11/SKULint";

export function SiteFooter() {
  const { locale } = useI18n();
  const copy = UI_COPY[locale].landing.footer;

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
        <div className="flex gap-6">
          <a href={repository} target="_blank" rel="noreferrer" className="hover:text-foreground">
            GitHub
          </a>
          <Link href="/rules" className="hover:text-foreground">
            {copy.rules}
          </Link>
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
    </footer>
  );
}
