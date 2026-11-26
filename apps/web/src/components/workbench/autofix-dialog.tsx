"use client";

import * as React from "react";
import { CheckCircle, Sparkle } from "@phosphor-icons/react";
import type { AuditIssue } from "@skulint/core";
import { Button } from "@/components/ui/button";
import { DialogContent } from "@/components/ui/dialog";
import { PLATFORM_META } from "@/lib/platforms";

const SKU_BANDS = ["1-10 SKUs", "11-50 SKUs", "51-200 SKUs", "200+ SKUs"];

export function AutofixDialog({
  open,
  onOpenChange,
  issue,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  issue: AuditIssue | null;
}) {
  const [email, setEmail] = React.useState("");
  const [band, setBand] = React.useState(SKU_BANDS[0]);
  const [note, setNote] = React.useState("");
  const [submitted, setSubmitted] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!open) return;
    setEmail("");
    setBand(SKU_BANDS[0]);
    setNote("");
    setSubmitted(false);
    setError(null);
  }, [open]);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Enter a valid work email.");
      return;
    }
    try {
      const key = "skulint.waitlist";
      const existing = JSON.parse(window.localStorage.getItem(key) ?? "[]") as unknown[];
      existing.push({
        email,
        band,
        note,
        issue: issue ? `${issue.platform}/${issue.ruleId}` : null,
        createdAt: new Date().toISOString(),
      });
      window.localStorage.setItem(key, JSON.stringify(existing));
      setSubmitted(true);
    } catch {
      setError("Local storage is unavailable in this browser.");
    }
  };

  return (
    <DialogContent
      open={open}
      onOpenChange={onOpenChange}
      title={submitted ? "Request saved" : "Auto-Fix with AI"}
      description={
        submitted
          ? "This preview build keeps early-access requests on this device."
          : "Early access to repaired, multi-platform image sets with visual QA."
      }
      footer={
        submitted ? (
          <Button variant="secondary" size="sm" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        ) : (
          <>
            <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
              Not now
            </Button>
            <Button variant="primary" size="sm" type="submit" form="autofix-form">
              Request early access
            </Button>
          </>
        )
      }
    >
      {submitted ? (
        <div className="py-4 text-center">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-success/25 bg-success/10 text-success">
            <CheckCircle size={22} weight="fill" aria-hidden="true" />
          </span>
          <p className="mt-4 text-[13px] text-ink">
            Saved for this browser.
          </p>
          <p className="mx-auto mt-2 max-w-[36ch] text-[11.5px] leading-relaxed text-ink-muted">
            No network request was made. The hosted waitlist endpoint ships with
            the Supabase integration. Until then, this request stays in
            localStorage on this device.
          </p>
        </div>
      ) : (
        <form id="autofix-form" onSubmit={submit} className="space-y-4">
          {issue ? (
            <div className="rounded-md border border-line bg-panel p-3">
              <div className="flex items-center gap-2">
                <span className="rounded-[4px] border border-accent/25 bg-accent-soft px-1.5 py-0.5 font-mono text-[9.5px] uppercase text-accent-bright">
                  {PLATFORM_META[issue.platform].short}
                </span>
                <span className="font-mono text-[10px] text-ink-faint">{issue.ruleId}</span>
              </div>
              <p className="mt-2 text-[12px] text-ink">{issue.title}</p>
            </div>
          ) : null}

          <div className="rounded-md border border-line bg-panel p-3">
            <div className="flex items-center gap-2 text-accent-bright">
              <Sparkle size={14} weight="fill" aria-hidden="true" />
              <p className="text-[11.5px] font-medium">What the commercial pass adds</p>
            </div>
            <ul className="mt-2 space-y-1.5 text-[11px] leading-relaxed text-ink-muted">
              <li>Six-platform compliant image set from one real photo.</li>
              <li>Visual QA diff for packaging text, logos and proportions.</li>
              <li>Early-bird price at $49/mo, or a free 3-SKU pilot.</li>
            </ul>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="autofix-email"
              className="block font-mono text-[10px] uppercase tracking-[0.06em] text-ink-muted"
            >
              Work email
            </label>
            <input
              id="autofix-email"
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@store.com"
              className="h-9 w-full rounded-md border border-line bg-raised px-3 text-[12.5px] text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="autofix-band"
              className="block font-mono text-[10px] uppercase tracking-[0.06em] text-ink-muted"
            >
              Monthly SKU volume
            </label>
            <select
              id="autofix-band"
              value={band}
              onChange={(event) => setBand(event.target.value)}
              className="h-9 w-full rounded-md border border-line bg-raised px-2.5 text-[12.5px] text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25"
            >
              {SKU_BANDS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="autofix-note"
              className="block font-mono text-[10px] uppercase tracking-[0.06em] text-ink-muted"
            >
              Catalog note (optional)
            </label>
            <textarea
              id="autofix-note"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              rows={2}
              placeholder="Category, marketplace mix, current workflow"
              className="w-full resize-none rounded-md border border-line bg-raised px-3 py-2 text-[12.5px] text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25"
            />
          </div>

          {error ? (
            <p role="alert" className="text-[11px] text-error">
              {error}
            </p>
          ) : null}

          <p className="text-[10.5px] leading-relaxed text-ink-faint">
            Preview build: the request is stored in localStorage only. No email
            is sent from this page.
          </p>
        </form>
      )}
    </DialogContent>
  );
}
