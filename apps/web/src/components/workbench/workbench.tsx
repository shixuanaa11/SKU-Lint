"use client";

import * as React from "react";
import {
  ArrowsClockwise,
  Plus,
  Sparkle,
  WarningCircle,
  X,
} from "@phosphor-icons/react";
import {
  type AuditIssue,
  type PlatformId,
  type SlotType,
} from "@skulint/core";
import { Button } from "@/components/ui/button";
import { downloadText, stemOf } from "@/lib/download";
import { LintWorkerClient } from "@/lib/lint-client";
import {
  MAX_FILE_BYTES,
  MAX_FILES,
} from "@/lib/lint-worker-types";
import { DEFAULT_PLATFORMS } from "@/lib/platforms";
import { fetchSampleFile, SAMPLE_IMAGES } from "@/lib/samples";
import { cn } from "@/lib/utils";
import { AutofixDialog } from "./autofix-dialog";
import { DisclosureDialog } from "./disclosure-dialog";
import {
  PlatformPicker,
  SlotToggle,
} from "./platform-picker";
import { ReportPanel } from "./report-panel";
import {
  Stage,
  type OverlayKey,
  type OverlayState,
  type StageEntry,
} from "./stage";

type DialogState =
  | { type: "autofix"; issue: AuditIssue | null }
  | { type: "disclosure" }
  | null;

const INITIAL_OVERLAYS: OverlayState = {
  heatmap: true,
  fill: true,
  margin: false,
  magnifier: false,
  crop: false,
};

export function Workbench() {
  const [entries, setEntries] = React.useState<StageEntry[]>([]);
  const entriesRef = React.useRef<StageEntry[]>([]);
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [platforms, setPlatforms] = React.useState<PlatformId[]>(DEFAULT_PLATFORMS);
  const [slot, setSlot] = React.useState<SlotType>("main");
  const [overlays, setOverlays] = React.useState<OverlayState>(INITIAL_OVERLAYS);
  const [activeIssueId, setActiveIssueId] = React.useState<string | null>(null);
  const [dialog, setDialog] = React.useState<DialogState>(null);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [liveMessage, setLiveMessage] = React.useState("");
  const workerRef = React.useRef<LintWorkerClient | null>(null);
  const runTokenRef = React.useRef(0);
  const addInputRef = React.useRef<HTMLInputElement>(null);
  const autoLoadedRef = React.useRef(false);

  React.useEffect(() => {
    entriesRef.current = entries;
  }, [entries]);

  React.useEffect(() => {
    try {
      const client = new LintWorkerClient();
      workerRef.current = client;
      return () => {
        client.dispose();
        workerRef.current = null;
      };
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : "The local analysis worker could not start",
      );
      return undefined;
    }
  }, []);

  React.useEffect(() => {
    return () => {
      for (const entry of entriesRef.current) URL.revokeObjectURL(entry.url);
    };
  }, []);

  React.useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 5_000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  React.useEffect(() => {
    if (!selectedId) return;
    const entry = entriesRef.current.find((item) => item.id === selectedId);
    if (!entry?.report) return;
    setLiveMessage(
      `Analysis complete. Score ${entry.report.score}. ${entry.report.issues.length} issue${
        entry.report.issues.length === 1 ? "" : "s"
      }.`,
    );
  }, [selectedId, entries]);

  const selected =
    entries.find((entry) => entry.id === selectedId) ?? entries[0] ?? null;

  const busy = entries.some(
    (entry) => entry.status === "analyzing" || entry.status === "queued",
  );

  const runAnalysis = React.useCallback(
    async (
      targets: StageEntry[],
      nextPlatforms: PlatformId[],
      nextSlot: SlotType,
    ) => {
      const client = workerRef.current;
      if (!client) {
        setNotice("The local engine is still starting. Try again in a moment.");
        return;
      }

      const token = ++runTokenRef.current;
      setActiveIssueId(null);
      setEntries((current) =>
        current.map((entry) =>
          targets.some((target) => target.id === entry.id)
            ? { ...entry, status: "analyzing", error: undefined }
            : entry,
        ),
      );

      for (const entry of targets) {
        if (token !== runTokenRef.current) return;
        try {
          const result = await client.analyze(
            entry.file,
            nextPlatforms,
            nextSlot,
            targets.length,
          );
          if (token !== runTokenRef.current) return;
          setEntries((current) =>
            current.map((item) =>
              item.id === entry.id
                ? {
                    ...item,
                    status: "done",
                    report: result.report,
                    heatmap: result.heatmap,
                    error: undefined,
                  }
                : item,
            ),
          );
        } catch (error) {
          if (token !== runTokenRef.current) return;
          setEntries((current) =>
            current.map((item) =>
              item.id === entry.id
                ? {
                    ...item,
                    status: "error",
                    error:
                      error instanceof Error
                        ? error.message
                        : "The image could not be analyzed",
                  }
                : item,
            ),
          );
        }
      }
    },
    [],
  );

  const addFiles = React.useCallback(
    (incoming: File[]) => {
      if (incoming.length === 0) return;
      const current = entriesRef.current;
      const accepted: File[] = [];

      for (const file of incoming) {
        const looksLikeImage =
          file.type.startsWith("image/") ||
          /\.(jpe?g|png|webp|gif|avif)$/i.test(file.name);
        if (!looksLikeImage) {
          setNotice(`${file.name} is not an image file.`);
          continue;
        }
        if (file.size > MAX_FILE_BYTES) {
          setNotice(`${file.name} is larger than 20 MB.`);
          continue;
        }
        accepted.push(file);
      }

      const room = MAX_FILES - current.length;
      if (room <= 0) {
        setNotice(`This build analyzes up to ${MAX_FILES} images at a time.`);
        return;
      }

      const fresh: StageEntry[] = accepted.slice(0, room).map((file) => ({
        id: crypto.randomUUID(),
        file,
        url: URL.createObjectURL(file),
        name: file.name,
        status: "queued",
        report: null,
        heatmap: null,
      }));

      if (fresh.length === 0) return;
      const next = [...current, ...fresh];
      entriesRef.current = next;
      setEntries(next);
      setSelectedId((previous) => previous ?? fresh[0].id);
      void runAnalysis(next, platforms, slot);
    },
    [platforms, runAnalysis, slot],
  );

  const loadSample = React.useCallback(
    async (id: string) => {
      const sample = SAMPLE_IMAGES.find((item) => item.id === id);
      if (!sample) return;
      try {
        const file = await fetchSampleFile(sample);
        addFiles([file]);
      } catch (error) {
        setNotice(
          error instanceof Error ? error.message : "Sample could not be loaded",
        );
      }
    },
    [addFiles],
  );

  React.useEffect(() => {
    if (autoLoadedRef.current) return;
    const sampleId = new URLSearchParams(window.location.search).get("sample");
    if (!sampleId) return;
    autoLoadedRef.current = true;
    void loadSample(sampleId);
  }, [loadSample]);

  React.useEffect(() => {
    const handlePaste = (event: ClipboardEvent) => {
      const files = Array.from(event.clipboardData?.files ?? []).filter(
        (file) =>
          file.type.startsWith("image/") ||
          /\.(jpe?g|png|webp|gif|avif)$/i.test(file.name),
      );
      if (files.length === 0) return;
      event.preventDefault();
      addFiles(files);
    };
    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
  }, [addFiles]);

  const togglePlatform = (platform: PlatformId) => {
    const next = platforms.includes(platform)
      ? platforms.filter((item) => item !== platform)
      : [...platforms, platform];

    if (next.length === 0) {
      setNotice("Keep at least one marketplace selected.");
      return;
    }

    setPlatforms(next);
    if (entriesRef.current.length > 0) {
      void runAnalysis(entriesRef.current, next, slot);
    }
  };

  const changeSlot = (nextSlot: SlotType) => {
    if (nextSlot === slot) return;
    setSlot(nextSlot);
    if (entriesRef.current.length > 0) {
      void runAnalysis(entriesRef.current, platforms, nextSlot);
    }
  };

  const toggleOverlay = (key: OverlayKey) => {
    setOverlays((current) => ({ ...current, [key]: !current[key] }));
  };

  const removeEntry = (id: string) => {
    const target = entriesRef.current.find((entry) => entry.id === id);
    if (target) URL.revokeObjectURL(target.url);

    const next = entriesRef.current.filter((entry) => entry.id !== id);
    entriesRef.current = next;
    setEntries(next);

    if (next.length === 0) {
      runTokenRef.current++;
      setSelectedId(null);
      setActiveIssueId(null);
      return;
    }

    if (selectedId === id) setSelectedId(next[0].id);
    void runAnalysis(next, platforms, slot);
  };

  const selectEntry = (id: string) => {
    setSelectedId(id);
    setActiveIssueId(null);
  };

  const focusIssue = (issue: AuditIssue) => {
    setActiveIssueId(`${issue.platform}:${issue.ruleId}`);
    setOverlays((current) => {
      const next = { ...current };
      if (issue.overlayType === "white_heatmap") next.heatmap = true;
      else if (issue.overlayType === "safe_margin") next.margin = true;
      else if (issue.overlayType === "bbox_fill" || issue.overlayType === "region_box") {
        next.fill = true;
      } else if (issue.overlayType === "crop_frame") next.crop = true;
      return next;
    });
    window.setTimeout(() => {
      document
        .getElementById(`issue-${issue.platform}-${issue.ruleId}`)
        ?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }, 0);
  };

  const exportReport = () => {
    if (!selected?.report) return;
    downloadText(
      JSON.stringify(selected.report, null, 2),
      `${stemOf(selected.name)}.audit.json`,
    );
  };

  return (
    <div className="flex min-h-[calc(100dvh-56px)] flex-col lg:h-[calc(100dvh-56px)] lg:min-h-0 lg:flex-row lg:overflow-hidden">
      <input
        ref={addInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        multiple
        className="sr-only"
        aria-label="Add product images"
        onChange={(event) => {
          addFiles(Array.from(event.target.files ?? []));
          event.target.value = "";
        }}
      />

      <section className="flex min-h-[640px] min-w-0 flex-col lg:min-h-0 lg:flex-1 lg:border-r lg:border-line">
        <div className="shrink-0 border-b border-line px-4 py-3 sm:px-5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
            <PlatformPicker
              selected={platforms}
              onToggle={togglePlatform}
              disabled={busy}
            />
            <span className="hidden h-4 w-px shrink-0 bg-line sm:block" aria-hidden="true" />
            <div className="flex shrink-0 items-center gap-2">
              <SlotToggle value={slot} onChange={changeSlot} disabled={busy} />
              <Button
                variant="ghost"
                size="sm"
                disabled={entries.length === 0 || busy}
                onClick={() =>
                  void runAnalysis(entriesRef.current, platforms, slot)
                }
              >
                <ArrowsClockwise
                  size={14}
                  className={busy ? "animate-spin" : undefined}
                  aria-hidden="true"
                />
                Re-run
              </Button>
            </div>
            <span className="ml-auto hidden text-[10.5px] text-ink-faint xl:block">
              Auto-runs on change
            </span>
          </div>
        </div>

        {entries.length >= 5 ? (
          <div className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2 border-b border-line bg-accent-soft/30 px-4 py-2 sm:px-5">
            <Sparkle size={13} className="text-accent-bright" aria-hidden="true" />
            <span className="text-[11px] text-ink-secondary">
              Managing a full catalog? Book a Shopify sweep across every SKU.
            </span>
            <button
              type="button"
              onClick={() => setDialog({ type: "autofix", issue: null })}
              className="ml-auto text-[11px] text-accent-bright transition-colors hover:text-ink"
            >
              Request a sweep
            </button>
          </div>
        ) : null}

        <Stage
          entry={selected}
          overlays={overlays}
          onToggleOverlay={toggleOverlay}
          onFiles={addFiles}
          onLoadSample={(id) => void loadSample(id)}
          busy={
            selected?.status === "analyzing" || selected?.status === "queued"
          }
        />

        {entries.length > 0 ? (
          <div className="shrink-0 border-t border-line">
            <div className="scroll-thin flex items-center gap-2 overflow-x-auto px-4 py-2 sm:px-5">
              <span className="mono-label mr-1 hidden shrink-0 uppercase sm:block">
                {entries.length} loaded
              </span>
              {entries.map((entry) => {
                const active = entry.id === selected?.id;
                const errorCount =
                  entry.report?.issues.filter((issue) => issue.severity === "error")
                    .length ?? 0;
                const warningCount =
                  entry.report?.issues.filter((issue) => issue.severity === "warning")
                    .length ?? 0;
                const dot =
                  entry.status === "error"
                    ? "bg-error"
                    : entry.status === "analyzing" || entry.status === "queued"
                      ? "bg-warning"
                      : errorCount > 0
                        ? "bg-error"
                        : warningCount > 0
                          ? "bg-warning"
                          : "bg-success";
                return (
                  <div key={entry.id} className="group relative shrink-0">
                    <button
                      type="button"
                      onClick={() => selectEntry(entry.id)}
                      aria-label={`View ${entry.name}`}
                      aria-pressed={active}
                      title={entry.name}
                      className={cn(
                        "relative block h-11 w-11 overflow-hidden rounded-[5px] border bg-raised transition-colors",
                        active
                          ? "border-accent ring-1 ring-accent/40"
                          : "border-line hover:border-line-strong",
                      )}
                    >
                      {/* object URLs cannot go through next/image */}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={entry.url}
                        alt=""
                        className="h-full w-full object-cover"
                        draggable={false}
                      />
                      <span
                        className={cn(
                          "absolute right-1 top-1 h-1.5 w-1.5 rounded-full ring-1 ring-black/40",
                          dot,
                        )}
                        aria-hidden="true"
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeEntry(entry.id)}
                      aria-label={`Remove ${entry.name}`}
                      className="absolute -left-1.5 -top-1.5 hidden h-5 w-5 items-center justify-center rounded-full border border-line bg-overlay text-ink-muted shadow-md transition-colors hover:text-ink group-hover:flex"
                    >
                      <X size={10} aria-hidden="true" />
                    </button>
                  </div>
                );
              })}
              <button
                type="button"
                onClick={() => addInputRef.current?.click()}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[5px] border border-dashed border-line-strong text-ink-faint transition-colors hover:border-accent/50 hover:text-ink-secondary"
                aria-label="Add more images"
              >
                <Plus size={14} aria-hidden="true" />
              </button>
              <span className="ml-auto hidden shrink-0 text-[10px] text-ink-faint md:block">
                Batch size feeds TikTok completeness
              </span>
            </div>
          </div>
        ) : null}
      </section>

      <aside className="flex min-h-[560px] flex-col border-t border-line bg-panel lg:min-h-0 lg:w-[clamp(400px,38vw,560px)] lg:shrink-0 lg:overflow-hidden lg:border-t-0">
        <ReportPanel
          entry={selected}
          platforms={platforms}
          slot={slot}
          activeIssueId={activeIssueId}
          onFocusIssue={focusIssue}
          onOpenDisclosure={() => setDialog({ type: "disclosure" })}
          onOpenAutofix={(issue) => setDialog({ type: "autofix", issue })}
          onExport={exportReport}
          onRetry={() => void runAnalysis(entriesRef.current, platforms, slot)}
        />
      </aside>

      <AutofixDialog
        open={dialog?.type === "autofix"}
        onOpenChange={(open) => {
          if (!open) setDialog(null);
        }}
        issue={dialog?.type === "autofix" ? dialog.issue : null}
      />

      <DisclosureDialog
        open={dialog?.type === "disclosure"}
        onOpenChange={(open) => {
          if (!open) setDialog(null);
        }}
        entry={selected}
      />

      <p className="sr-only" aria-live="polite">
        {liveMessage}
      </p>

      {notice ? (
        <div
          role="status"
          className="fixed bottom-5 left-5 z-50 flex max-w-[360px] items-start gap-2 rounded-md border border-line bg-overlay px-3 py-2 text-[11.5px] leading-relaxed text-ink-secondary shadow-[0_16px_48px_rgba(0,0,0,0.55)]"
        >
          <WarningCircle size={14} className="mt-0.5 shrink-0 text-warning" aria-hidden="true" />
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="-mr-1 ml-1 flex h-5 w-5 shrink-0 items-center justify-center rounded text-ink-faint hover:text-ink"
            aria-label="Dismiss"
          >
            <X size={11} aria-hidden="true" />
          </button>
        </div>
      ) : null}
    </div>
  );
}
