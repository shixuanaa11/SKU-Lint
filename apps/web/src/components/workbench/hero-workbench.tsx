"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowDownToLine,
  ArrowRight,
  CircleAlert,
  CopyCheck,
  FileImage,
  Link2,
  Loader2,
  Maximize2,
  Minimize2,
  Plus,
  ScanFace,
  Sparkles,
  Upload,
  Wand2,
} from "lucide-react";
import {
  PLATFORM_ORDER,
  findDuplicatePairs,
  runByokPreFlightAudit,
  type AuditIssue,
  type BYOKConfig,
  type DuplicatePair,
  type PlatformId,
  type SlotType,
} from "@skulint/core";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  DEFAULT_BYOK_CONFIG,
  createCorsResilientFetch,
  isByokReady,
  loadByokConfig,
  resizeFileToJpegDataUrl,
} from "@/lib/byok";
import {
  computeSemanticEmbedding,
  detectPersonAndHand,
  type MediaPipePersonResult,
} from "@/lib/mediapipe-client";
import { LintWorkerClient, type ClientAnalysisResult } from "@/lib/lint-client";
import { MAX_FILE_BYTES, MAX_FILES } from "@/lib/lint-worker-types";
import { PLATFORM_META } from "@/lib/platforms";
import { PlatformIcon } from "@/components/brand/platform-icon";
import { downloadBlob, downloadText, stemOf } from "@/lib/download";
import { useI18n } from "@/lib/i18n/provider";
import { localizeIssue } from "@/lib/i18n/rules";
import { UI_COPY } from "@/lib/i18n/ui";
import { cn } from "@/lib/utils";
import { ByokDrawer } from "./byok-drawer";
import { DriftDiffWorkbench } from "./drift-diff";
import { MetadataFix } from "./metadata-fix";
import { OpticalStage } from "./optical-stage";
import { ProModal } from "./pro-modal";

const samples = [
  { name: "1", src: "/samples/specshot-rgb254.png", file: "sample-01-rgb254.png" },
  { name: "2", src: "/samples/specshot-promo.png", file: "sample-02-promo-text.png" },
  { name: "3", src: "/samples/specshot-hand.png", file: "sample-03-ai-hand.png" },
];

type WorkbenchMode = "preflight" | "drift";

export function HeroWorkbench() {
  const { locale } = useI18n();
  const zh = locale === "zh";
  const copy = UI_COPY[locale].workbench;
  const copyRef = useRef(copy);
  copyRef.current = copy;

  const [mode, setMode] = useState<WorkbenchMode>("preflight");
  const [file, setFile] = useState<File | null>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [sample, setSample] = useState<number | null>(0);
  const platforms = PLATFORM_ORDER;
  const [slot, setSlot] = useState<SlotType>("main");
  const [result, setResult] = useState<ClientAnalysisResult | null>(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [overlays, setOverlays] = useState(["heatmap"]);
  const [focus, setFocus] = useState(false);
  const [dragging, setDragging] = useState(false);

  // BYOK L3 state
  const [byokConfig, setByokConfig] = useState<BYOKConfig>(DEFAULT_BYOK_CONFIG);
  const [byokOpen, setByokOpen] = useState(false);
  const [vlmIssues, setVlmIssues] = useState<AuditIssue[]>([]);
  const [vlmBusy, setVlmBusy] = useState(false);
  const [humanChecked, setHumanChecked] = useState<Record<string, boolean>>({});

  // Local Next.js backend Auto-Fix & URL fetch state
  const [fixBusy, setFixBusy] = useState(false);
  const [urlBarOpen, setUrlBarOpen] = useState(false);
  const [urlInput, setUrlInput] = useState("");
  const [urlBusy, setUrlBusy] = useState(false);

  // Batch duplicate embeddings (L1 pixel + optional L1.5 MediaPipe semantic)
  const [embeddings, setEmbeddings] = useState<Record<string, number[]>>({});
  const [semanticEmbeddings, setSemanticEmbeddings] = useState<Record<string, number[]>>({});

  // MediaPipe L1.5 local person/hand detection state
  const [mpResult, setMpResult] = useState<MediaPipePersonResult | null>(null);
  const [mpBusy, setMpBusy] = useState(false);

  // Pro Beta modal
  const [proOpen, setProOpen] = useState(false);
  const [proContext, setProContext] = useState<string | undefined>(undefined);

  const worker = useRef<LintWorkerClient | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const request = useRef(0);
  const loadToken = useRef(0);

  useEffect(() => {
    setByokConfig(loadByokConfig());
  }, []);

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
    setVlmIssues([]);
    setHumanChecked({});
    setEmbeddings({});
    setSemanticEmbeddings({});
    setMpResult(null);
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
      setVlmIssues([]);
      setHumanChecked({});
      setEmbeddings({});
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
    setVlmIssues([]);
    setMpResult(null);
    setHumanChecked({});
    void worker.current
      .analyze(file, platforms, slot, files.length)
      .then((value) => {
        if (token === request.current) {
          setResult(value);
          setBusy(false);
          setEmbeddings((prev) => ({
            ...prev,
            [`${file.name}:${file.size}`]: value.embedding,
          }));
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

  // Background embedding scan for remaining batch files when >=2 files are loaded
  useEffect(() => {
    if (files.length < 2 || !worker.current) return;
    let cancelled = false;
    const client = worker.current;
    void (async () => {
      for (const item of files) {
        if (cancelled) return;
        const key = `${item.name}:${item.size}`;
        if (embeddings[key]) continue;
        try {
          const res = await client.analyze(item, platforms, slot, files.length);
          if (!cancelled) {
            setEmbeddings((prev) =>
              prev[key] ? prev : { ...prev, [key]: res.embedding },
            );
          }
        } catch {
          /* Ignore individual batch scan errors */
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [files]);

  // Background MediaPipe L1.5 MobileNetV3 semantic embedding upgrade when >=2 files are loaded
  useEffect(() => {
    if (files.length < 2) return;
    let cancelled = false;
    void (async () => {
      for (const item of files) {
        if (cancelled) return;
        const key = `${item.name}:${item.size}`;
        try {
          const vec = await computeSemanticEmbedding(item);
          if (!cancelled) {
            setSemanticEmbeddings((prev) => (prev[key] ? prev : { ...prev, [key]: vec }));
          }
        } catch {
          /* Fall back silently to L1 pixel embeddings if WebGL/WASM is unavailable. */
          return;
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [files]);

  const duplicatePairs: DuplicatePair[] = useMemo(() => {
    if (files.length < 2) return [];
    const hasAllSemantic = files.every(
      (item) => Boolean(semanticEmbeddings[`${item.name}:${item.size}`]),
    );
    const sourceMap = hasAllSemantic ? semanticEmbeddings : embeddings;
    const entries = files
      .map((item) => {
        const vec = sourceMap[`${item.name}:${item.size}`];
        return vec ? { fileName: item.name, embedding: vec } : null;
      })
      .filter((entry): entry is { fileName: string; embedding: number[] } => entry !== null);
    if (entries.length < 2) return [];
    return findDuplicatePairs(entries, hasAllSemantic ? 0.92 : 0.9);
  }, [files, embeddings, semanticEmbeddings]);

  useEffect(() => {
    let depth = 0;
    const hasFiles = (event: DragEvent) => event.dataTransfer?.types.includes("Files");
    const enter = (event: DragEvent) => {
      if (mode !== "preflight") return;
      if (hasFiles(event)) {
        event.preventDefault();
        depth++;
        setDragging(true);
      }
    };
    const over = (event: DragEvent) => {
      if (mode !== "preflight") return;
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
      if (mode !== "preflight") return;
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
  }, [acceptFiles, mode]);

  useEffect(() => {
    const fullscreen = () => setFocus(document.fullscreenElement === frame.current);
    document.addEventListener("fullscreenchange", fullscreen);
    return () => document.removeEventListener("fullscreenchange", fullscreen);
  }, []);

  const handleRunMediaPipe = async () => {
    if (!file || mpBusy) return;
    setMpBusy(true);
    try {
      const detected = await detectPersonAndHand(file);
      setMpResult(detected);
      if (detected.hasPersonOrHand) {
        const parts = [
          detected.facesCount > 0
            ? zh
              ? `${detected.facesCount} 张人脸`
              : `${detected.facesCount} face(s)`
            : null,
          detected.handsCount > 0
            ? zh
              ? `${detected.handsCount} 只手部`
              : `${detected.handsCount} hand(s)`
            : null,
        ]
          .filter(Boolean)
          .join(zh ? "、" : " & ");
        toast.info(
          zh
            ? `MediaPipe L1.5 检测到 ${parts}（${detected.durationMs}ms），如为 AI 生成建议写入 XMP 披露`
            : `MediaPipe L1.5 detected ${parts} (${detected.durationMs}ms) — add XMP disclosure if AI-generated`,
        );
      } else {
        toast.success(
          zh
            ? `MediaPipe L1.5 本地检测通过：未检测到人物或手部（${detected.durationMs}ms）`
            : `MediaPipe L1.5 passed: no person or hand detected (${detected.durationMs}ms)`,
        );
      }
    } catch (cause) {
      toast.error(
        cause instanceof Error
          ? cause.message
          : zh
            ? "MediaPipe 本地模型加载失败"
            : "MediaPipe on-device check failed",
      );
    } finally {
      setMpBusy(false);
    }
  };

  const handleRunVlmAudit = async () => {
    if (!file || !result) return;
    if (!isByokReady(byokConfig)) {
      setByokOpen(true);
      toast.info(
        zh ? "请先配置 BYOK 视觉模型 API Key" : "Configure your BYOK vision API key first",
      );
      return;
    }
    setVlmBusy(true);
    try {
      const dataUrl = await resizeFileToJpegDataUrl(file, 1024, 0.8);
      const { issues: semanticIssues } = await runByokPreFlightAudit(
        byokConfig,
        dataUrl,
        platforms,
        slot,
        result.report.metadata.hasAmazonSyntheticXmp,
        createCorsResilientFetch(byokConfig.apiKey),
      );
      setVlmIssues(semanticIssues);
      if (semanticIssues.length === 0) {
        toast.success(
          zh ? "L3 语义审计通过：未发现违规文字、水印或拼图" : "L3 semantic audit passed: no text, watermarks, or collages detected",
        );
      } else {
        toast.info(
          zh
            ? `L3 语义审计发现 ${semanticIssues.length} 项提示`
            : `L3 semantic audit flagged ${semanticIssues.length} item(s)`,
        );
      }
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "L3 VLM audit failed");
    } finally {
      setVlmBusy(false);
    }
  };

  const handleAutoFix = async () => {
    if (!file || fixBusy) return;
    setFixBusy(true);
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("platforms", platforms.join(","));
      form.append("format", "png");

      const response = await fetch("/api/fix", {
        method: "POST",
        body: form,
      });

      if (!response.ok) {
        const err = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(err.error || (zh ? "一键修复失败" : "Auto-fix failed"));
      }

      const beforePassed = response.headers.get("X-SKULint-Before-Passed");
      const afterPassed = response.headers.get("X-SKULint-After-Passed");
      const blob = await response.blob();
      const fixedName = `${stemOf(file.name)}.skulint-fixed.png`;
      const fixedFile = new File([blob], fixedName, { type: "image/png" });

      setFile(fixedFile);
      setFiles((prev) => (prev.length <= 1 ? [fixedFile] : [fixedFile, ...prev.filter((f) => f !== file)]));
      setSample(null);
      setVlmIssues([]);
      setHumanChecked({});
      downloadBlob(blob, fixedName, "image/png");

      toast.success(
        zh
          ? `合规修复完成并已下载${beforePassed && afterPassed ? `（通过项 ${beforePassed} → ${afterPassed}）` : ""}`
          : `Fixed image ready & downloaded${beforePassed && afterPassed ? ` (${beforePassed} → ${afterPassed} passed)` : ""}`,
      );
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : zh ? "一键修复失败" : "Auto-fix failed");
    } finally {
      setFixBusy(false);
    }
  };

  const handleFetchUrl = async () => {
    const trimmed = urlInput.trim();
    if (!trimmed || urlBusy) return;
    setUrlBusy(true);
    try {
      const response = await fetch("/api/fetch-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: trimmed }),
      });
      if (!response.ok) {
        const err = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(err.error || (zh ? "图片拉取失败" : "Failed to fetch image"));
      }
      const blob = await response.blob();
      const fileName = response.headers.get("X-SKULint-File-Name") || "remote-product.png";
      const fetchedFile = new File([blob], fileName, { type: blob.type || "image/png" });
      acceptFiles([fetchedFile]);
      setUrlInput("");
      setUrlBarOpen(false);
      toast.success(zh ? `已加载远程图片：${fileName}` : `Loaded remote image: ${fileName}`);
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : zh ? "图片拉取失败" : "Failed to fetch image");
    } finally {
      setUrlBusy(false);
    }
  };

  const [platformFilter, setPlatformFilter] = useState<PlatformId | "all">("all");

  const report = result?.report ?? null;
  const allIssues = [
    ...(report?.issues.filter((issue) => issue.severity !== "pass") ?? []),
    ...vlmIssues,
  ];
  const filteredIssues =
    platformFilter === "all"
      ? allIssues
      : allIssues.filter((issue) => issue.platform === platformFilter);
  const displayIssues =
    platformFilter === "all"
      ? Array.from(
          new Map(
            filteredIssues.map((issue) => [`${issue.platform}:${issue.ruleId}`, issue]),
          ).values(),
        )
      : filteredIssues;

  const platformSummaries = report?.platformSummaries ?? [];
  const activeSummary =
    platformFilter === "all"
      ? null
      : (platformSummaries.find((s) => s.platform === platformFilter) ?? null);
  const displayPassed = activeSummary ? activeSummary.passedRules : (report?.passedRules ?? 0);
  const displayTotal = activeSummary ? activeSummary.evaluatedRules : (report?.evaluatedRules ?? 0);
  const errorCount = filteredIssues.filter((issue) => issue.severity === "error").length;
  const warningCount = filteredIssues.filter((issue) => issue.severity === "warning").length;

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

      {/* Product intro & 2 distinct mode cards */}
      <div className="mb-6 space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <h1 className="text-[28px] font-medium leading-[1.18] tracking-[-0.03em] text-foreground sm:text-[34px]">
              {zh ? "商品图上架前合规体检" : "Pre-flight compliance check for product photos"}
            </h1>
            <p className="mt-2 text-[14px] leading-relaxed text-ink-secondary sm:text-[15px]">
              {zh
                ? "一次对照 Amazon、TikTok Shop、Walmart、GMC、Etsy 五大平台规范，100% 浏览器本地运行，无需注册、图片绝不上传。"
                : "Checks Amazon, TikTok Shop, Walmart, GMC, and Etsy rules in one pass — 100% locally in your browser with zero uploads."}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <ByokDrawer
              config={byokConfig}
              onChange={setByokConfig}
              open={byokOpen}
              onOpenChange={setByokOpen}
            />
            {mode === "preflight" && (
              <Button
                variant="secondary"
                size="icon"
                className="h-8 w-8 rounded-full"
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
                {focus ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
              </Button>
            )}
          </div>
        </div>

        {/* Two clear functional mode cards */}
        <div
          role="tablist"
          aria-label={zh ? "工作台模式" : "Workbench mode"}
          className="grid gap-3 sm:grid-cols-2"
        >
          {(
            [
              {
                id: "preflight" as const,
                step: "01",
                title: zh ? "五平台合规预检" : "Multi-Platform Pre-Flight",
                desc: zh
                  ? "拖入商品图，自动检测纯白底、主体占比、安全白边、分辨率与 AI 披露元数据。"
                  : "Drop product photos to inspect pure-white BG, framing, safe margins, resolution & AI metadata.",
                badge: zh ? "免费本地 · 5 平台分开算" : "Free Local · 5 Marketplaces",
              },
              {
                id: "drift" as const,
                step: "02",
                title: zh ? "AI 生图防漂移对比" : "AI Render Drift Diff",
                desc: zh
                  ? "实拍原图 vs AI 场景图并排比对，查主体偏色 (ΔE00)、包装字乱码与 Logo 畸变。"
                  : "Compare real photo vs AI render side-by-side for color shift (ΔE00), packaging typos & logo warp.",
                badge: zh ? "防货不对板退货" : "Prevent 'Not As Described' Returns",
              },
            ] as const
          ).map((item) => {
            const active = mode === item.id;
            return (
              <button
                key={item.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setMode(item.id)}
                className={cn(
                  "flex flex-col items-start rounded-2xl p-4 text-left transition-all duration-200",
                  active
                    ? "zone-mode-active"
                    : "border border-border bg-secondary/40 opacity-80 hover:bg-secondary/75 hover:opacity-100",
                )}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        "inline-flex h-5 items-center rounded-full px-2 font-mono text-[11px] font-medium",
                        active
                          ? "bg-foreground text-background"
                          : "bg-accent text-muted-foreground",
                      )}
                    >
                      {item.step}
                    </span>
                    <span className="text-[14.5px] font-medium text-foreground">
                      {item.title}
                    </span>
                  </div>
                  <span className="rounded-full bg-background/80 px-2.5 py-0.5 text-[11px] text-muted-foreground">
                    {item.badge}
                  </span>
                </div>
                <p className="mt-2 text-[12.5px] leading-relaxed text-ink-secondary">
                  {item.desc}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {mode === "drift" ? (
        <DriftDiffWorkbench
          byokConfig={byokConfig}
          onOpenByok={() => setByokOpen(true)}
        />
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-secondary/45 px-3.5 py-2.5">
            <div className="flex flex-wrap items-center gap-3">
              <div
                role="group"
                aria-label={copy.slotAria}
                className="inline-flex items-center rounded-full bg-background/80 p-0.5 text-[13px] border border-border/70"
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
                    title={
                      value === "main"
                        ? zh
                          ? "主图（Main）：严格检查纯白底、占比、触边与白边"
                          : "Main image: strict pure-white background, subject fill, and edge rules"
                        : zh
                          ? "副图（Secondary）：放宽纯白底限制，检查分辨率、体积、格式与色域"
                          : "Secondary image: checks resolution, file size, format, and color space"
                    }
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
                    title={copy.samples[index]}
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
            </div>

            <div className="flex flex-wrap items-center gap-2">

              <Button
                variant="secondary"
                size="sm"
                onClick={() => setUrlBarOpen((prev) => !prev)}
                className="h-8 rounded-full px-3"
              >
                <Link2 size={14} />
                {zh ? "链接" : "URL"}
              </Button>

              <Button
                variant="primary"
                size="sm"
                onClick={() => input.current?.click()}
                className="h-8 rounded-full px-4"
              >
                <Upload size={14} />
                {copy.upload}
              </Button>
            </div>
          </div>

          {urlBarOpen && (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void handleFetchUrl();
              }}
              className="mb-5 flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-secondary/60 p-2.5"
            >
              <Input
                type="url"
                value={urlInput}
                onChange={(event) => setUrlInput(event.target.value)}
                placeholder={
                  zh
                    ? "粘贴商品图片链接（如 https://cdn.shopify.com/.../sku.jpg）"
                    : "Paste a product image URL (e.g. https://cdn.shopify.com/.../sku.jpg)"
                }
                className="h-9 flex-1 bg-background text-[13px]"
                required
              />
              <Button
                type="submit"
                variant="primary"
                size="sm"
                disabled={urlBusy || !urlInput.trim()}
                className="h-9 rounded-full px-4"
              >
                {urlBusy ? <Loader2 size={14} className="animate-spin" /> : <Link2 size={14} />}
                {urlBusy ? (zh ? "拉取中…" : "Fetching…") : zh ? "拉取并检测" : "Fetch & Lint"}
              </Button>
            </form>
          )}

          {files.length >= 5 && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-secondary/70 px-4 py-3 text-[13px]">
              <span className="text-foreground">
                {zh
                  ? `已载入 ${files.length} 张商品图 · 拥有 50+ SKU？预约 Shopify 店铺一键全量合规巡检。`
                  : `${files.length} images loaded · Managing 50+ SKUs? Join the early-bird list for Shopify full-catalog compliance scans.`}
              </span>
              <Button
                variant="secondary"
                size="xs"
                onClick={() => {
                  setProContext(`batch-banner-${files.length}-images`);
                  setProOpen(true);
                }}
              >
                {zh ? "了解 Pro 批量巡检" : "Explore Pro Batch"}
                <ArrowRight size={12} />
              </Button>
            </div>
          )}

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

              <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[12px] text-muted-foreground">
                <span className="truncate">
                  {sample === 0
                    ? zh
                      ? "示例 1：肉眼看似纯白，实为 RGB(254,254,254) 灰白底且主体占比不足"
                      : "Sample 1: Looks white to the eye, but background is RGB(254,254,254) & undersized"
                    : sample === 1
                      ? zh
                        ? "示例 2：带 50% OFF 促销贴纸的商品图（可点击右侧「查促销字/水印」用 AI 识图检出）"
                        : "Sample 2: Product photo with 50% OFF promo sticker (test with AI Promo Text & Watermark check)"
                      : sample === 2
                        ? zh
                          ? "示例 3：含真实手部的商品图（可点右侧「查人物/手部」本地识别，再写入 AI 披露标签）"
                          : "Sample 3: Product photo with human hand (test with Free Person/Hand check & XMP disclosure)"
                        : file
                          ? file.name
                          : copy.loadingSample}
                </span>
                <span className="shrink-0">{copy.localPrivacy}</span>
              </div>
            </div>

            <aside
              className="flex min-w-0 flex-col gap-4 lg:min-h-[440px]"
              aria-label={copy.title}
              aria-busy={busy}
            >
              {/* Zone 1: 5-Platform Compliance Overview Card */}
              <div className="zone-card-summary rounded-2xl p-4" aria-live="polite">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11.5px] font-medium uppercase tracking-[0.06em] text-muted-foreground">
                    {zh ? "01 · 五大平台通过总览" : "01 · Marketplace Pass Summary"}
                  </span>
                  {report && (
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium",
                        errorCount > 0
                          ? "bg-red-500/10 text-error"
                          : warningCount > 0
                            ? "bg-amber-500/10 text-warning"
                            : "bg-emerald-500/10 text-success",
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          "h-1.5 w-1.5 rounded-full",
                          errorCount > 0
                            ? "bg-error"
                            : warningCount > 0
                              ? "bg-warning"
                              : "bg-success",
                        )}
                      />
                      {errorCount > 0
                        ? zh
                          ? `${errorCount} 项高危报错`
                          : `${errorCount} blocking`
                        : warningCount > 0
                          ? zh
                            ? `${warningCount} 项建议复核`
                            : `${warningCount} review`
                          : zh
                            ? "全部通过"
                            : "All passed"}
                    </span>
                  )}
                </div>

                <div className="mt-2.5 flex items-baseline gap-2">
                  <span
                    className="tnum text-[38px] font-medium leading-none tracking-[-0.04em] text-foreground"
                    aria-label={
                      report
                        ? `${displayPassed} of ${displayTotal} checks passed`
                        : "Checks pending"
                    }
                  >
                    {busy || !report ? "—" : `${displayPassed} / ${displayTotal}`}
                  </span>
                  <span className="text-[14px] font-normal text-muted-foreground">
                    {zh ? "项通过" : "checks passed"}
                  </span>
                </div>

                {report && platformSummaries.length > 0 && (
                  <div
                    role="group"
                    aria-label={zh ? "按平台查看通过项" : "Per-platform pass counts"}
                    className="mt-3.5 grid grid-cols-2 gap-1.5 sm:grid-cols-3"
                  >
                    <button
                      type="button"
                      aria-pressed={platformFilter === "all"}
                      onClick={() => setPlatformFilter("all")}
                      className={cn(
                        "flex items-center justify-between rounded-xl border px-2.5 py-1.5 text-[12px] transition-all",
                        platformFilter === "all"
                          ? "border-foreground/25 bg-foreground font-medium text-background shadow-xs"
                          : "border-border/80 bg-background/75 text-ink-secondary hover:bg-background hover:text-foreground",
                      )}
                    >
                      <span>{zh ? "全部" : "All"}</span>
                      <span className="tnum font-mono text-[11px] opacity-85">
                        {report.passedRules}/{report.evaluatedRules}
                      </span>
                    </button>

                    {platformSummaries.map((summary) => {
                      const active = platformFilter === summary.platform;
                      const dotClass =
                        summary.status === "pass"
                          ? "bg-success"
                          : summary.status === "warning"
                            ? "bg-warning"
                            : "bg-error";
                      return (
                        <button
                          key={summary.platform}
                          type="button"
                          aria-pressed={active}
                          onClick={() =>
                            setPlatformFilter(active ? "all" : summary.platform)
                          }
                          className={cn(
                            "flex items-center justify-between gap-1.5 rounded-xl border px-2.5 py-1.5 text-[12px] transition-all",
                            active
                              ? "border-foreground/30 bg-background font-medium text-foreground shadow-xs"
                              : "border-border/80 bg-background/70 text-ink-secondary hover:bg-background hover:text-foreground",
                          )}
                        >
                          <span className="flex min-w-0 items-center gap-1.5">
                            <span
                              aria-hidden="true"
                              className={cn("h-1.5 w-1.5 shrink-0 rounded-full", dotClass)}
                            />
                            <PlatformIcon platform={summary.platform} size={12} />
                            <span className="truncate">
                              {summary.platform === "gmc"
                                ? "GMC"
                                : PLATFORM_META[summary.platform].short}
                            </span>
                          </span>
                          <span className="tnum shrink-0 font-mono text-[11px] text-muted-foreground">
                            {summary.passedRules}/{summary.evaluatedRules}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                <p className="mt-3 text-[12px] text-muted-foreground">
                  {busy
                    ? copy.analyzing
                    : report
                      ? zh
                        ? "点击上方任意平台卡片，可单独筛选该平台的违规详情。"
                        : "Click any marketplace card above to filter its exact issues below."
                      : copy.uploadPrompt}
                </p>
              </div>

              {/* Zone 2: Optional Deep Checks (Distinct Gradients for Free Local vs AI Vision) */}
              <div className="grid gap-2.5">
                <div className="zone-card-local-ml flex items-center justify-between gap-3 rounded-2xl p-3.5">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[13px] font-medium text-foreground">
                        {zh ? "查人物 / 手部" : "Check Person / Hand"}
                      </span>
                      <span className="rounded-full bg-emerald-500/12 px-2 py-0.5 text-[10.5px] font-medium text-emerald-700 dark:text-emerald-300">
                        {zh ? "免费 · 本地运行" : "Free · On-Device"}
                      </span>
                    </div>
                    <p className="mt-1 text-[11.5px] leading-snug text-ink-secondary">
                      {zh
                        ? "识别是否含真人脸或手部，防止漏标 Amazon AI 人物披露。"
                        : "Detects faces or hands locally so you never miss Amazon AI disclosures."}
                    </p>
                  </div>
                  <Button
                    variant="secondary"
                    size="xs"
                    disabled={!report || busy || mpBusy}
                    onClick={() => void handleRunMediaPipe()}
                    className="shrink-0 rounded-full bg-background/90 hover:bg-background"
                  >
                    {mpBusy ? (
                      <Loader2 size={12} className="animate-spin" />
                    ) : (
                      <ScanFace size={12} />
                    )}
                    {mpBusy
                      ? zh
                        ? "检测中…"
                        : "Scanning…"
                      : zh
                        ? "开始检测"
                        : "Scan"}
                  </Button>
                </div>

                <div className="zone-card-ai-vision flex items-center justify-between gap-3 rounded-2xl p-3.5">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[13px] font-medium text-foreground">
                        {zh ? "AI 查促销字 / 水印 / 道具" : "AI Check: Promo Text & Watermarks"}
                      </span>
                      <span className="rounded-full bg-violet-500/12 px-2 py-0.5 text-[10.5px] font-medium text-violet-700 dark:text-violet-300">
                        {isByokReady(byokConfig)
                          ? zh
                            ? "Key 已就绪"
                            : "Key Ready"
                          : zh
                            ? "需填自有 Key"
                            : "Own API Key"}
                      </span>
                    </div>
                    <p className="mt-1 text-[11.5px] leading-snug text-ink-secondary">
                      {zh
                        ? "用你自己的视觉大模型排查 50% OFF 等促销字、水印、假人模特与多余道具。"
                        : "Uses your vision model key to catch 50% OFF overlays, watermarks, mannequins & props."}
                    </p>
                  </div>
                  <Button
                    variant="secondary"
                    size="xs"
                    disabled={!report || busy || vlmBusy}
                    onClick={() => void handleRunVlmAudit()}
                    className="shrink-0 rounded-full bg-background/90 hover:bg-background"
                  >
                    <Sparkles size={12} />
                    {vlmBusy
                      ? zh
                        ? "识图中…"
                        : "Checking…"
                      : isByokReady(byokConfig)
                        ? zh
                          ? "立即识图"
                          : "Run AI"
                        : zh
                          ? "配置 Key"
                          : "Set Key"}
                  </Button>
                </div>
              </div>

              {/* Zone 3: Detailed Issue Ledger */}
              <div className="flex-1 rounded-2xl border border-border bg-card px-4 py-1">
                <div className="flex items-center justify-between border-b border-border py-3">
                  <span className="text-[11.5px] font-medium uppercase tracking-[0.06em] text-muted-foreground">
                    {zh ? "02 · 检测明细与元数据" : "02 · Findings & Metadata"}
                  </span>
                  {report && (
                    <span className="font-mono text-[11.5px] text-muted-foreground">
                      {displayIssues.length} {zh ? "项待关注" : "items"}
                    </span>
                  )}
                </div>

                <div className="divide-y divide-border">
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

                {duplicatePairs.length > 0 && (
                  <div className="py-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <span
                          aria-hidden="true"
                          className="h-2 w-2 shrink-0 rounded-full bg-warning"
                        />
                        <h3 className="flex items-center gap-1.5 text-[14px] font-medium text-foreground">
                          <CopyCheck size={14} />
                          {zh ? "批量套图疑似重复角度 (>90%)" : "Near-duplicate SKU images (>90%)"}
                        </h3>
                      </div>
                      <span className="shrink-0 text-[12px] text-muted-foreground">
                        TikTok
                      </span>
                    </div>
                    <ul className="mt-2 space-y-1 pl-[18px] font-mono text-[12px] text-ink-secondary">
                      {duplicatePairs.slice(0, 3).map((pair, idx) => (
                        <li key={idx}>
                          {pair.aName} ↔ {pair.bName} ({(pair.similarity * 100).toFixed(1)}%)
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {mpResult && (
                  <div className="animate-fade-up py-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <span
                          aria-hidden="true"
                          className={cn(
                            "h-2 w-2 shrink-0 rounded-full",
                            mpResult.hasPersonOrHand && !report?.metadata.hasAmazonSyntheticXmp
                              ? "bg-warning"
                              : "bg-success",
                          )}
                        />
                        <h3 className="text-[14px] font-medium text-foreground">
                          {mpResult.hasPersonOrHand
                            ? zh
                              ? "本地检测到真人脸或手部（需关注 AI 人物披露）"
                              : "Person or hand detected on-device (AI disclosure check)"
                            : zh
                              ? "未检测到真人脸或手部"
                              : "No person or hand detected"}
                        </h3>
                      </div>
                      <span className="shrink-0 font-mono text-[12px] text-muted-foreground">
                        L1.5 ML
                      </span>
                    </div>
                    <p className="mt-1.5 pl-[18px] text-[13px] leading-relaxed text-ink-secondary">
                      {mpResult.hasPersonOrHand
                        ? report?.metadata.hasAmazonSyntheticXmp
                          ? zh
                            ? `MediaPipe 本地检出 ${mpResult.facesCount} 张人脸、${mpResult.handsCount} 只手部（${mpResult.durationMs}ms），当前图片已写入 Amazon AI 人物披露 XMP。`
                            : `MediaPipe detected ${mpResult.facesCount} face(s) and ${mpResult.handsCount} hand(s) (${mpResult.durationMs}ms). Amazon synthetic-performer XMP is already present.`
                          : zh
                            ? `MediaPipe 本地检出 ${mpResult.facesCount} 张人脸、${mpResult.handsCount} 只手部（${mpResult.durationMs}ms）。如果画面中的人物/手部由 AI 生成，请使用下方 XMP 工具无损写入 contains-synthetic-performer 标签。`
                            : `MediaPipe detected ${mpResult.facesCount} face(s) and ${mpResult.handsCount} hand(s) (${mpResult.durationMs}ms). If AI-generated, use the XMP tool below to inject Amazon's contains-synthetic-performer tag losslessly.`
                        : zh
                          ? `MediaPipe 本地模型（FaceDetector + HandLandmarker）扫描完成，耗时 ${mpResult.durationMs}ms，图片未离开本机。`
                          : `On-device MediaPipe scan (FaceDetector + HandLandmarker) completed in ${mpResult.durationMs}ms with zero uploads.`}
                    </p>
                  </div>
                )}

                {report &&
                  displayIssues.map((issue, idx) => {
                    const localized = localizeIssue(locale, issue);
                    const checked = Boolean(humanChecked[issue.ruleId]);
                    return (
                      <div
                        key={`${issue.platform}:${issue.ruleId}`}
                        className="animate-fade-up py-4"
                        style={{ animationDelay: `${idx * 45}ms` }}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-2.5">
                            <span
                              aria-hidden="true"
                              className={cn(
                                "h-2 w-2 shrink-0 rounded-full",
                                checked
                                  ? "bg-success"
                                  : issue.severity === "error"
                                    ? "bg-error"
                                    : "bg-warning",
                              )}
                            />
                            <h3 className="text-[14px] font-medium text-foreground">
                              {localized.title}
                            </h3>
                          </div>
                          <span
                            className={cn(
                              "inline-flex shrink-0 items-center gap-1.5 text-[12px] font-medium",
                              issue.layer === "L3_BYOK_VLM"
                                ? "text-muted-foreground"
                                : PLATFORM_META[issue.platform].badgeTextClass,
                            )}
                          >
                            {issue.layer !== "L3_BYOK_VLM" && (
                              <PlatformIcon platform={issue.platform} size={13} />
                            )}
                            <span>
                              {issue.layer === "L3_BYOK_VLM"
                                ? "L3 AI"
                                : PLATFORM_META[issue.platform].short}
                            </span>
                          </span>
                        </div>

                        <p className="mt-1.5 pl-[18px] text-[13px] leading-relaxed text-ink-secondary">
                          {localized.message}
                        </p>

                        {issue.requiresHumanCheck && (
                          <div className="mt-2.5 flex items-center gap-2 pl-[18px]">
                            <Checkbox
                              id={`hitl-${issue.ruleId}`}
                              checked={checked}
                              onCheckedChange={(val) =>
                                setHumanChecked((prev) => ({
                                  ...prev,
                                  [issue.ruleId]: val === true,
                                }))
                              }
                            />
                            <Label
                              htmlFor={`hitl-${issue.ruleId}`}
                              className="text-[12px] text-muted-foreground"
                            >
                              {zh
                                ? "已人工复核确认（该道具随商品附带或已移除）"
                                : "Verified by human reviewer (included in SKU or removed)"}
                            </Label>
                          </div>
                        )}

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

                          <div className="flex items-center gap-1.5">
                            {issue.overlayType && (
                              <Button
                                variant="secondary"
                                size="xs"
                                onClick={() =>
                                  setOverlays([
                                    issue.overlayType === "bbox_fill"
                                      ? "fill"
                                      : issue.overlayType === "safe_margin"
                                        ? "margin"
                                        : "heatmap",
                                  ])
                                }
                              >
                                {copy.highlight}
                              </Button>
                            )}

                            {issue.severity === "error" &&
                              issue.fixAction?.type === "commercial_autofix_cta" && (
                                <Button
                                  variant="ghost"
                                  size="xs"
                                  disabled={fixBusy}
                                  className="text-foreground"
                                  onClick={() => void handleAutoFix()}
                                >
                                  {fixBusy ? (
                                    <Loader2 size={12} className="animate-spin" />
                                  ) : (
                                    <Wand2 size={12} />
                                  )}
                                  {zh ? "一键合规修复" : "Auto-Fix"}
                                </Button>
                              )}
                          </div>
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
              </div>

              {/* Zone 4: Action & Auto-Fix Dock */}
              <div className="zone-card-autofix space-y-2.5 rounded-2xl p-4">
                <p className="text-[11.5px] font-medium uppercase tracking-[0.06em] text-muted-foreground">
                  {zh ? "03 · 修复与导出" : "03 · Fix & Export"}
                </p>
                {report && report.passedRules < report.evaluatedRules && slot === "main" && (
                  <Button
                    variant="primary"
                    size="lg"
                    disabled={!file || busy || fixBusy}
                    className="w-full"
                    onClick={() => void handleAutoFix()}
                  >
                    {fixBusy ? <Loader2 size={15} className="animate-spin" /> : <Wand2 size={15} />}
                    {fixBusy
                      ? zh
                        ? "正在本地校准纯白底与构图…"
                        : "Calibrating white BG & framing…"
                      : zh
                        ? "一键校准纯白底与占比并下载"
                        : "Auto-Fix White BG & Download"}
                  </Button>
                )}
                <Button
                  variant={
                    report && report.passedRules < report.evaluatedRules && slot === "main"
                      ? "secondary"
                      : "primary"
                  }
                  size="lg"
                  disabled={!report || busy}
                  className="w-full"
                  onClick={() => {
                    if (report) {
                      const fullReport = {
                        ...report,
                        issues: [...report.issues, ...vlmIssues],
                        duplicatePairs,
                      };
                      downloadText(
                        JSON.stringify(fullReport, null, 2),
                        `${stemOf(report.fileName)}.audit.json`,
                      );
                      toast.success(copy.exportedToast);
                    }
                  }}
                >
                  <ArrowDownToLine size={15} />
                  {copy.exportReport}
                </Button>
                <p className="pt-0.5 text-center text-[11.5px] text-muted-foreground">
                  {copy.disclaimer}
                </p>
              </div>
            </aside>
          </div>
        </>
      )}

      <ProModal open={proOpen} onOpenChange={setProOpen} contextNote={proContext} />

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
