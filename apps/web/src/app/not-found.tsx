import Link from "next/link";
import { ArrowLeft, MagnifyingGlass } from "@phosphor-icons/react/dist/ssr";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[calc(100dvh-56px)] max-w-[560px] flex-col items-center justify-center px-4 py-16 text-center">
      <span className="flex h-11 w-11 items-center justify-center rounded-md border border-line bg-panel">
        <MagnifyingGlass size={21} className="text-ink-muted" aria-hidden="true" />
      </span>
      <p className="mt-6 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-faint">
        404 / Not found
      </p>
      <h1 className="mt-3 text-[28px] font-semibold tracking-[-0.03em] text-ink">
        This page is not in the catalog.
      </h1>
      <p className="mt-3 max-w-[40ch] text-[13px] leading-relaxed text-ink-muted">
        The URL may have changed. The workbench and the rule reference are one
        click away.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
        <Button asChild variant="primary" size="sm">
          <Link href="/lint">Open the workbench</Link>
        </Button>
        <Button asChild variant="ghost" size="sm">
          <Link href="/">
            <ArrowLeft size={13} aria-hidden="true" />
            Back home
          </Link>
        </Button>
      </div>
    </div>
  );
}
