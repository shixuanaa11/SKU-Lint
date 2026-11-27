"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowDownToLine,
  CircleAlert,
  FileImage,
  Maximize2,
  Minimize2,
  Plus,
  Upload,
} from "lucide-react";
import { PLATFORM_ORDER, type PlatformId, type SlotType } from "@skulint/core";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LintWorkerClient, type ClientAnalysisResult } from "@/lib/lint-client";
import { MAX_FILE_BYTES, MAX_FILES } from "@/lib/lint-worker-types";
import { PLATFORM_META } from "@/lib/platforms";
import { downloadText, stemOf } from "@/lib/download";
import { useI18n } from "@/lib/i18n/provider";
import { localizeIssue } from "@/lib/i18n/rules";
import { UI_COPY } from "@/lib/i18n/ui";
import { cn } from "@/lib/utils";
import { OpticalStage } from "./optical-stage";
import { MetadataFix } from "./metadata-fix";

const samples = [
  { name: "1", src: "/samples/specshot-rgb254.png", file: "sample-01-rgb254.png" },
  { name: "2", src: "/samples/specshot-promo.png", file: "sample-02-promo-text.png" },
  { name: "3", src: "/samples/specshot-hand.png", file: "sample-03-ai-hand.png" },
];

function useAnimatedScore(target: number | null) {
  const [display, setDisplay] = useState<number | null>(target);

  useEffect(() => {
    if (target === null) {
      setDisplay(null);
      return;
    }
    const start = display ?? Math.max(0, target - 18);
    if (start === target) {
      setDisplay(target);
      return;
    }
    let frameId = 0;
    const duration = 360;
    const startedAt = performance.now();

    const step = (now: number) => {
      const progress = Math.min(1, (now - startedAt) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(start + (target - start) * eased));
      if (progress < 1) {
        frameId = requestAnimationFrame(step);
      }
    };
    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target]);

  return display;
}

export function HeroWorkbench() {
  const { locale } = useI18n();
  const copy = UI_COPY[locale].workbench;
  const copyRef = useRef(copy);
  copyRef.current = copy;

  const [file, setFile] = useState<File | null>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [sample, setSample] = useState<number | null>(0);
  const [platforms, setPlatforms] = useState<PlatformId[]>(["amazon", "gmc"]);
  const [slot, setSlot] = useState<SlotType>("main");
  const [result, setResult] = useState<ClientAnalysisResult | null>(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [overlays, setOverlays] = useState(["heatmap"]);
  const [focus, setFocus] = useState(false);
  const [dragging, setDragging] = useState(false);

  const worker = useRef<LintWorkerClient | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const request = useRef(0);
  const loadToken = useRef(0);

  const acceptFiles = useCallback((incoming: File[]) => {
    ++loadToken.current;
    const valid = incoming.filter(
      (item) =>
        /^(image\/(jpeg|png|webp|gif|avif))$/.test(item.type) &&
        item.size <= MAX_FILE_BYTES,
    );
    if (valid.length !== incoming.length) {
      toast.error(copyRef.current.invalidFileToast);
    }
    const accepted = valid.slice(0, MAX_FILES);
    if (!accepted[0]) return;
    if (valid.length > MAX_FILES) {
      toast.info(copyRef.current.maxFilesToast(MAX_FILES));
    }
    setFiles(accepted);
    setFile(accepted[0]);
    setSample(null);
    document.getElementById("pre-flight")?.scrollIntoView({ block: "start" });
  }, []);

  const loadSample = useCallback(async (index: number) => {
    const target = samples[index];
    if (!target) return;
    const token = ++loadToken.current;
    setError("");
    try {
      const response = await fetch(target.src);
      if (!response.ok) {
        throw new Error(copyRef.current.sampleLoadErr);
      }
      const blob = await response.blob();
      if (token !== loadToken.current) return;
      const next = new File([blob], target.file, { type: "image/png" });
      setSample(index);
      setFile(next);
      setFiles([next]);
      setOverlays(["heatmap"]);
    } catch (cause) {
      if (token === loadToken.current) {
        setBusy(false);
        setError(cause instanceof Error ? cause.message : copyRef.current.sampleLoadErr);
      }
    }
  }, []);

  useEffect(() => {
    try {
      worker.current = new LintWorkerClient();
    } catch {
      setError(copyRef.current.workerErr);
      setBusy(false);
    }
    void loadSample(0);
    return () => {
      ++request.current;
      ++loadToken.current;
      worker.current?.dispose();
      worker.current = null;
    };
  }, [loadSample]);

  useEffect(() => {
    if (!file || !worker.current) return;
    const token = ++request.current;
    setBusy(true);
    setResult(null);
    setError("");
    void worker.current
      .analyze(file, platforms, slot, files.length)
      .then((value) => {
        if (token === request.current) {
          setResult(value);
          setBusy(false);
        }
      })
      .catch((cause) => {
        if (token === request.current) {
          setError(cause instanceof Error ? cause.message : copyRef.current.analyzeErr);
          setBusy(false);
        }
      });
    return () => {
      ++request.current;
    };
  }, [file, platforms, slot, files.length]);

  useEffect(() => {
    let depth = 0;
    const hasFiles = (event: DragEvent) => event.dataTransfer?.types.includes("Files");
    const enter = (event: DragEvent) => {
      if (hasFiles(event)) {
        event.preventDefault();
        depth++;
        setDragging(true);
      }
    };
    const over = (event: DragEvent) => {
      if (hasFiles(event)) {
        event.preventDefault();
        if (event.dataTransfer) event.dataTransfer.dropEffect = "copy";
      }
    };
    const leave = (event: DragEvent) => {
      event.preventDefault();
      depth = Math.max(0, depth - 1);
      if (!depth) setDragging(false);
    };
    const drop = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      depth = 0;
      setDragging(false);
      acceptFiles(Array.from(event.dataTransfer?.files ?? []));
    };
    const reset = () => {
      depth = 0;
      setDragging(false);
    };
    window.addEventListener("dragenter", enter);
    window.addEventListener("dragover", over);
    window.addEventListener("dragleave", leave);
    window.addEventListener("drop", drop);
    window.addEventListener("blur", reset);
    window.addEventListener("dragend", reset);
    return () => {
      window.removeEventListener("dragenter", enter);
      window.removeEventListener("dragover", over);
      window.removeEventListener("dragleave", leave);
      window.removeEventListener("drop", drop);
      window.removeEventListener("blur", reset);
      window.removeEventListener("dragend", reset);
    };
  }, [acceptFiles]);

  useEffect(() => {
    const fullscreen = () => setFocus(document.fullscreenElement === frame.current);
    document.addEventListener("fullscreenchange", fullscreen);
    return () => document.removeEventListener("fullscreenchange", fullscreen);
  }, []);

  const togglePlatform = (id: PlatformId) => {
    if (platforms.includes(id)) {
      if (platforms.length > 1) {
        setPlatforms(platforms.filter((item) => item !== id));
      }
    } else {
      setPlatforms([...platforms, id]);
    }
  };

  const report = result?.report ?? null;
  const animatedScore = useAnimatedScore(report?.score ?? null);
  const issues = report?.issues.filter((issue) => issue.severity !== "pass") ?? [];
  const displayIssues = Array.from(
    new Map(issues.map((issue) => [issue.ruleId, issue])).values(),
  );
  const errorCount = issues.filter((issue) => issue.severity === "error").length;
  const warningCount = issues.filter((issue) => issue.severity === "warning").length;

  return (
    <section
      id="pre-flight"
      ref={frame}
      className={cn("scroll-mt-20 pb-16 pt-8 sm:pt-10", focus && "workbench-focus")}
    >
      <Input
        ref={input}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
        aria-label={copy.upload}
        className="hidden"
        onChange={(event) => {
          acceptFiles(Array.from(event.target.files ?? []));
          event.target.value = "";
        }}
      />

      <div className="mb-7 flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <h1 className="text-[26px] font-medium leading-[1.2] tracking-[-0.025em] text-foreground sm:text-[28px]">
            {copy.title}
          </h1>

          <div
            role="group"
            aria-label={copy.marketplacesAria}
            className="flex flex-wrap items-center gap-1"
          >
            {PLATFORM_ORDER.map((id) => {
              const active = platforms.includes(id);
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => togglePlatform(id)}
                  className={cn(
                    "h-8 rounded-full px-3 text-[13px] transition-colors duration-150",
                    active
                      ? "bg-accent font-medium text-foreground"
                      : "text-muted-foreground hover:bg-[var(--hover-fill)] hover:text-foreground",
                  )}
                >
                  {id === "gmc" ? "GMC" : PLATFORM_META[id].label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            role="group"
            aria-label={copy.slotAria}
            className="inline-flex items-center rounded-full bg-secondary p-0.5 text-[13px]"
          >
            {(
              [
                ["main", copy.slotMain],
                ["secondary", copy.slotSecondary],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={slot === value}
                onClick={() => setSlot(value)}
                className={cn(
                  "h-7 rounded-full px-3 transition-all duration-150",
                  slot === value
                    ? "bg-card font-medium text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="hidden items-center gap-1 text-[13px] text-muted-foreground sm:flex">
            <span className="mr-1">{copy.sampleLabel}</span>
            {samples.map((item, index) => (
              <button
                key={item.name}
                type="button"
                aria-label={copy.samples[index]}
                aria-pressed={sample === index}
                onClick={() => void loadSample(index)}
                className={cn(
                  "h-7 w-7 rounded-full text-[13px] transition-colors",
                  sample === index
                    ? "bg-accent font-medium text-foreground"
                    : "hover:bg-[var(--hover-fill)] hover:text-foreground",
                )}
              >
                {item.name}
              </button>
            ))}
          </div>

          <Button
            variant="primary"
            size="sm"
            onClick={() => input.current?.click()}
            className="h-8 rounded-full px-4"
          >
            <Upload size={14} />
            {copy.upload}
          </Button>

          <Button
            variant="ghost"
            size="icon"
            aria-label={focus ? copy.focusExit : copy.focusEnter}
            onClick={async () => {
              try {
                if (document.fullscreenElement) await document.exitFullscreen();
                else if (frame.current?.requestFullscreen) {
                  await frame.current.requestFullscreen();
                } else {
                  toast.info(copy.fullscreenUnavailable);
                }
              } catch {
                toast.error(copy.fullscreenFailed);
              }
            }}
          >
            {focus ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
          </Button>
        </div>
      </div>

      <div className="workbench-split">
        <div className="min-w-0 space-y-3">
          <OpticalStage
            file={file}
            report={report}
            heatmap={result?.heatmap ?? null}
            overlays={overlays}
            onOverlays={setOverlays}
            busy={busy}
          />

          {files.length > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {files.map((item, index) => (
                <button
                  key={`${item.name}-${index}`}
                  type="button"
                  onClick={() => {
                    setFile(item);
                    setSample(null);
                  }}
                  className={cn(
                    "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-[13px] transition-colors",
                    item === file
                      ? "bg-primary font-medium text-primary-foreground"
                      : "bg-secondary text-ink-secondary hover:bg-accent hover:text-foreground",
                  )}
                >
                  <FileImage size={13} />
                  <span className="max-w-36 truncate">{item.name}</span>
                </button>
              ))}
              <Button
                variant="ghost"
                size="xs"
                onClick={() => input.current?.click()}
                className="shrink-0 rounded-full"
              >
                <Plus size={13} /> {copy.add}
              </Button>
            </div>
          )}

          <div className="flex items-center justify-between px-1 text-[12px] text-muted-foreground">
            <span className="truncate">{file ? file.name : copy.loadingSample}</span>
            <span className="shrink-0">{copy.localPrivacy}</span>
          </div>
        </div>

        <aside
          className="flex min-w-0 flex-col lg:min-h-[440px]"
          aria-label={copy.title}
          aria-busy={busy}
        >
          <div className="border-b border-border pb-5" aria-live="polite">
            <div className="flex items-baseline gap-2">
              <span
                className="tnum text-[44px] font-medium leading-none tracking-[-0.04em] text-foreground"
                aria-label={`Score ${report?.score ?? "pending"}`}
              >
                {busy ? "—" : (animatedScore ?? "—")}
              </span>
              <span className="text-[18px] font-normal text-muted-foreground">/ 100</span>
            </div>
            <p className="mt-2.5 text-[14px] text-ink-secondary">
              {busy
                ? copy.analyzing
                : report
                  ? copy.summary(errorCount, warningCount, report.passedRules)
                  : copy.uploadPrompt}
            </p>
          </div>

          <div className="flex-1 divide-y divide-border">
            {error && (
              <div role="alert" className="py-5">
                <p className="flex items-center gap-2 text-[14px] font-medium text-error">
                  <CircleAlert size={16} /> {copy.analysisFailed}
                </p>
                <p className="mt-1.5 text-[13px] text-ink-secondary">{error}</p>
                <Button
                  variant="secondary"
                  size="sm"
                  className="mt-3 rounded-full"
                  onClick={() => input.current?.click()}
                >
                  {copy.chooseAnother}
                </Button>
              </div>
            )}

            {busy && (
              <div role="status" className="space-y-4 py-6">
                <div className="h-4 w-2/3 animate-pulse rounded-md bg-secondary" />
                <div className="h-3.5 w-full animate-pulse rounded-md bg-secondary" />
                <div className="h-3.5 w-1/2 animate-pulse rounded-md bg-secondary" />
              </div>
            )}

            {report &&
              displayIssues.map((issue, idx) => {
                const localized = localizeIssue(locale, issue);
                return (
                  <div
                    key={issue.ruleId}
                    className="animate-fade-up py-4"
                    style={{ animationDelay: `${idx * 45}ms` }}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <span
                          aria-hidden="true"
                          className={cn(
                            "h-2 w-2 shrink-0 rounded-full",
                            issue.severity === "error" ? "bg-error" : "bg-warning",
                          )}
                        />
                        <h3 className="text-[14px] font-medium text-foreground">
                          {localized.title}
                        </h3>
                      </div>
                      <span className="shrink-0 text-[12px] text-muted-foreground">
                        {PLATFORM_META[issue.platform].short}
                      </span>
                    </div>

                    <p className="mt-1.5 pl-[18px] text-[13px] leading-relaxed text-ink-secondary">
                      {localized.message}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pl-[18px]">
                      {localized.measured !== undefined ? (
                        <span className="font-mono text-[12px] text-muted-foreground">
                          {String(localized.measured)}
                          {localized.expected !== undefined
                            ? ` → ${String(localized.expected)}`
                            : ""}
                        </span>
                      ) : (
                        <span className="font-mono text-[12px] text-muted-foreground">
                          {issue.ruleId}
                        </span>
                      )}

                      {issue.overlayType && (
                        <Button
                          variant="secondary"
                          size="xs"
                          onClick={() =>
                            setOverlays([
                              issue.overlayType === "bbox_fill" ? "fill" : "heatmap",
                            ])
                          }
                        >
                          {copy.highlight}
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}

            {report && (
              <div
                className="animate-fade-up py-4"
                style={{ animationDelay: `${displayIssues.length * 45}ms` }}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span
                      aria-hidden="true"
                      className={cn(
                        "h-2 w-2 shrink-0 rounded-full",
                        report.metadata.hasAmazonSyntheticXmp
                          ? "bg-success"
                          : "bg-warning",
                      )}
                    />
                    <h3 className="text-[14px] font-medium text-foreground">
                      {copy.aiDisclosureTitle}
                    </h3>
                  </div>
                  <span className="shrink-0 text-[12px] text-muted-foreground">
                    XMP / IPTC
                  </span>
                </div>
                <p className="mt-1.5 pl-[18px] text-[13px] leading-relaxed text-ink-secondary">
                  {report.metadata.hasAmazonSyntheticXmp ? copy.aiPresent : copy.aiMissing}
                </p>
                {file && (
                  <div className="mt-3 pl-[18px]">
                    <MetadataFix
                      key={file.name + report.sha256}
                      file={file}
                      report={report}
                    />
                  </div>
                )}
              </div>
            )}

            {report && (
              <div className="flex items-center justify-between gap-3 py-4">
                <div className="flex items-center gap-2.5">
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 shrink-0 rounded-full bg-success"
                  />
                  <span className="text-[14px] font-medium text-foreground">
                    {copy.resolutionTitle}
                  </span>
                </div>
                <span className="font-mono text-[12px] text-muted-foreground">
                  {report.dimensions.width} × {report.dimensions.height} ·{" "}
                  {report.dimensions.format.toUpperCase()}
                </span>
              </div>
            )}
          </div>

          <div className="pt-5">
            <Button
              variant="primary"
              size="lg"
              disabled={!report || busy}
              className="w-full"
              onClick={() => {
                if (report) {
                  downloadText(
                    JSON.stringify(report, null, 2),
                    `${stemOf(report.fileName)}.audit.json`,
                  );
                  toast.success(copy.exportedToast);
                }
              }}
            >
              <ArrowDownToLine size={15} />
              {copy.exportReport}
            </Button>
            <p className="mt-2.5 text-center text-[12px] text-muted-foreground">
              {copy.disclaimer}
            </p>
          </div>
        </aside>
      </div>

      {dragging &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-background/75 p-6 backdrop-blur-xl"
            role="status"
          >
            <div className="glass-modal flex h-full w-full flex-col items-center justify-center rounded-3xl border border-dashed border-line-strong text-center">
              <Upload size={28} className="mb-4 text-foreground" />
              <p className="text-[24px] font-medium tracking-[-0.02em] text-foreground">
                {copy.dropTitle}
              </p>
              <p className="mt-2 text-[14px] text-muted-foreground">
                {copy.dropSub(MAX_FILES)}
              </p>
            </div>
          </div>,
          document.fullscreenElement ?? document.body,
        )}
    </section>
  );
}
