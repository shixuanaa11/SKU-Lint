"use client";

import Link from "next/link";
import { ArrowLeft, MagnifyingGlass } from "@phosphor-icons/react/dist/ssr";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/provider";

export default function NotFound() {
  const { t } = useI18n();

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-56px)] max-w-[560px] flex-col items-center justify-center px-4 py-16 text-center">
      <span className="flex h-11 w-11 items-center justify-center rounded-md border border-line bg-panel">
        <MagnifyingGlass size={21} className="text-ink-muted" aria-hidden="true" />
      </span>
      <p className="mt-6 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-faint">
        {t.notFound.eyebrow}
      </p>
      <h1 className="mt-3 text-[28px] font-semibold tracking-[-0.03em] text-ink">
        {t.notFound.title}
      </h1>
      <p className="mt-3 max-w-[40ch] text-[13px] leading-relaxed text-ink-muted">
        {t.notFound.body}
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
        <Button asChild variant="primary" size="sm">
          <Link href="/lint">{t.notFound.openWorkbench}</Link>
        </Button>
        <Button asChild variant="ghost" size="sm">
          <Link href="/">
            <ArrowLeft size={13} aria-hidden="true" />
            {t.notFound.backHome}
          </Link>
        </Button>
      </div>
    </div>
  );
}
