"use client";

import { Globe } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/provider";
import type { Locale } from "@/lib/i18n/types";
import { cn } from "@/lib/utils";

export function LanguageToggle({ className }: { className?: string }) {
  const { locale, setLocale } = useI18n();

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
        <button
          key={code}
          type="button"
          aria-pressed={locale === code}
          onClick={() => setLocale(code)}
          className={cn(
            "h-7 rounded-full px-2.5 transition-all duration-150",
            locale === code
              ? "bg-card font-medium text-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

export function CompactLanguageButton({ className }: { className?: string }) {
  const { locale, setLocale } = useI18n();
  const next: Locale = locale === "en" ? "zh" : "en";

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={() => setLocale(next)}
      aria-label={locale === "en" ? "切换到中文" : "Switch to English"}
      className={cn("h-8 gap-1.5 rounded-full px-3 text-[13px]", className)}
    >
      <Globe size={14} />
      <span>{locale === "en" ? "中文" : "EN"}</span>
    </Button>
  );
}
