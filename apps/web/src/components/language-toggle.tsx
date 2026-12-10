"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Globe } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/provider";
import { localizePath } from "@/lib/i18n/routes";
import type { Locale } from "@/lib/i18n/types";
import { cn } from "@/lib/utils";

export function LanguageToggle({ className }: { className?: string }) {
  const pathname = usePathname();
  const { locale } = useI18n();

  return (
    <div
      role="group"
      aria-label="Language"
      className={cn(
        "inline-flex items-center rounded-full bg-secondary p-0.5 text-[12px]",
        className,
      )}
    >
      {(
        [
          ["en", "EN"],
          ["zh", "中文"],
        ] as const
      ).map(([code, label]) => (
        <Link
          key={code}
          href={localizePath(pathname || "/", code)}
          aria-current={locale === code ? "page" : undefined}
          className={cn(
            "inline-flex h-7 items-center rounded-full px-2.5 transition-all duration-150",
            locale === code
              ? "bg-card font-medium text-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {label}
        </Link>
      ))}
    </div>
  );
}

export function CompactLanguageButton({ className }: { className?: string }) {
  const pathname = usePathname();
  const { locale } = useI18n();
  const next: Locale = locale === "en" ? "zh" : "en";
  const target = localizePath(pathname || "/", next);

  return (
    <Button
      asChild
      variant="ghost"
      size="sm"
      className={cn("h-8 gap-1.5 rounded-full px-3 text-[13px]", className)}
    >
      <Link
        href={target}
        hrefLang={next === "zh" ? "zh-CN" : "en"}
        aria-label={locale === "en" ? "切换到中文" : "Switch to English"}
      >
        <Globe size={14} />
        <span>{locale === "en" ? "中文" : "EN"}</span>
      </Link>
    </Button>
  );
}
