"use client";

import { WarningOctagon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/provider";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { t } = useI18n();

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-56px)] max-w-[560px] flex-col items-center justify-center px-4 py-16 text-center">
      <span className="flex h-11 w-11 items-center justify-center rounded-md border border-error/25 bg-error/10 text-error">
        <WarningOctagon size={21} aria-hidden="true" />
      </span>
      <h1 className="mt-5 text-[24px] font-semibold tracking-[-0.025em] text-ink">
        {t.errorPage.title}
      </h1>
      <p className="mt-3 max-w-[42ch] text-[13px] leading-relaxed text-ink-muted">
        {t.errorPage.body}
      </p>
      {error.digest ? (
        <p className="mt-2 font-mono text-[10px] text-ink-faint">ref {error.digest}</p>
      ) : null}
      <Button variant="primary" size="sm" className="mt-6" onClick={reset}>
        {t.errorPage.reload}
      </Button>
    </div>
  );
}
