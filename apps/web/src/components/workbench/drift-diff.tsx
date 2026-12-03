"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  compareDriftLocal,
  runByokDriftAudit,
  type BYOKConfig,
  type LocalDriftResult,
  type VlmDriftDiffResult,
} from "@skulint/core";
import {
  AlertTriangle,
  CheckCircle2,
  Crosshair,
  RotateCcw,
  Sparkles,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  createCorsResilientFetch,
  isByokReady,
  resizeFileToJpegDataUrl,
} from "@/lib/byok";
import { useI18n } from "@/lib/i18n/provider";
import { cn } from "@/lib/utils";

interface LoadedImage {
  file: File;
  imageData: ImageData;
  previewUrl: string;
}

async function decodeToImageData(file: File, maxSize = 640): Promise<LoadedImage> {
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) throw new Error("Canvas context unavailable");
    ctx.drawImage(bitmap, 0, 0, width, height);
    const imageData = ctx.getImageData(0, 0, width, height);
    const previewUrl = URL.createObjectURL(file);
    return { file, imageData, previewUrl };
  } finally {
    bitmap.close();
  }
}

function rgbCss(rgb: [number, number, number]): string {
  return `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`;
}

export function DriftDiffWorkbench({
  byokConfig,
  onOpenByok,
}: {
  byokConfig: BYOKConfig;
  onOpenByok: () => void;
}) {
  const { locale } = useI18n();
  const zh = locale === "zh";

  const [original, setOriginal] = useState<LoadedImage | null>(null);
  const [generated, setGenerated] = useState<LoadedImage | null>(null);
  const [origPoint, setOrigPoint] = useState<[number, number] | null>(null);
  const [genPoint, setGenPoint] = useState<[number, number] | null>(null);
  const [localResult, setLocalResult] = useState<LocalDriftResult | null>(null);
  const [vlmResult, setVlmResult] = useState<VlmDriftDiffResult | null>(null);
  const [vlmBusy, setVlmBusy] = useState(false);

  const origInput = useRef<HTMLInputElement>(null);
  const genInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (original?.previewUrl) URL.revokeObjectURL(original.previewUrl);
    };
  }, [original]);

  useEffect(() => {
    return () => {
      if (generated?.previewUrl) URL.revokeObjectURL(generated.previewUrl);
    };
  }, [generated]);

  useEffect(() => {
    if (!original || !generated) {
      setLocalResult(null);
      return;
    }
    const res = compareDriftLocal(original.imageData, generated.imageData, {
      originalPoint: origPoint,
      generatedPoint: genPoint,
    });
    setLocalResult(res);
  }, [original, generated, origPoint, genPoint]);

  const loadSide = useCallback(
    async (side: "original" | "generated", file: File | undefined) => {
      if (!file) return;
      try {
        const decoded = await decodeToImageData(file);
        setVlmResult(null);
        if (side === "original") {
          setOriginal(decoded);
          setOrigPoint(null);
        } else {
          setGenerated(decoded);
          setGenPoint(null);
        }
      } catch {
        toast.error(zh ? "无法解码该图片文件" : "Could not decode image file");
      }
    },
    [zh],
  );

  const loadDemoPair = async () => {
    try {
      const [resA, resB] = await Promise.all([
        fetch("/samples/specshot-rgb254.png"),
        fetch("/samples/specshot-promo.png"),
      ]);
      const [blobA, blobB] = await Promise.all([resA.blob(), resB.blob()]);
      await Promise.all([
        loadSide("original", new File([blobA], "original-real.png", { type: "image/png" })),
        loadSide("generated", new File([blobB], "ai-generated.png", { type: "image/png" })),
      ]);
    } catch {
      toast.error(zh ? "示例对加载失败" : "Could not load sample pair");
    }
  };

  const handleRunVlmDiff = async () => {
    if (!original || !generated) return;
    if (!isByokReady(byokConfig)) {
      onOpenByok();
      toast.info(zh ? "请先配置 BYOK 视觉模型 API Key" : "Configure your BYOK vision API key first");
      return;
    }
    setVlmBusy(true);
    try {
      const [origUrl, genUrl] = await Promise.all([
        resizeFileToJpegDataUrl(original.file, 1024, 0.8),
        resizeFileToJpegDataUrl(generated.file, 1024, 0.8),
      ]);
      const diff = await runByokDriftAudit(
        byokConfig,
        origUrl,
        genUrl,
        createCorsResilientFetch(byokConfig.apiKey),
      );
      setVlmResult(diff);
      toast.success(zh ? "L3 包装文字与结构防漂移审计完成" : "L3 packaging text & fidelity audit complete");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "VLM drift audit failed");
    } finally {
      setVlmBusy(false);
    }
  };

  const renderSlot = (
    side: "original" | "generated",
    loaded: LoadedImage | null,
    point: [number, number] | null,
    setPoint: (pt: [number, number] | null) => void,
    inputRef: React.RefObject<HTMLInputElement | null>,
  ) => {
    const label =
      side === "original"
        ? zh
          ? "实拍原图 (Original Real Photo)"
          : "Original Real Photo"
        : zh
          ? "AI 生图成片 (AI-Generated Photo)"
          : "AI-Generated Photo";

    return (
      <div className="flex flex-col space-y-2">
        <div className="flex items-center justify-between px-1">
          <span className="text-[13px] font-medium text-foreground">{label}</span>
          <div className="flex items-center gap-1.5">
            {point && (
              <button
                type="button"
                onClick={() => setPoint(null)}
                className="inline-flex items-center gap-1 rounded-full bg-secondary px-2 py-0.5 text-[11px] text-muted-foreground hover:text-foreground"
              >
                <RotateCcw size={11} />
                {zh ? "重置取色点" : "Reset point"}
              </button>
            )}
            <Button
              variant="secondary"
              size="xs"
              onClick={() => inputRef.current?.click()}
            >
              <Upload size={12} />
              {loaded ? (zh ? "更换" : "Replace") : (zh ? "上传" : "Upload")}
            </Button>
          </div>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif"
          className="hidden"
          onChange={(e) => {
            void loadSide(side, e.target.files?.[0]);
            e.target.value = "";
          }}
        />

        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            void loadSide(side, e.dataTransfer.files?.[0]);
          }}
          className="optical-stage bg-optical-stage relative flex h-[340px] items-center justify-center overflow-hidden rounded-2xl border border-border p-4"
        >
          {loaded ? (
            <div className="relative flex max-h-full max-w-full items-center justify-center">
              <img
                src={loaded.previewUrl}
                alt={label}
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                  const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
                  setPoint([nx, ny]);
                }}
                className="max-h-[300px] max-w-full cursor-crosshair rounded-lg object-contain shadow-xs"
              />
              {point && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -ml-3 -mt-3 flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#FF007F] bg-white/80 text-[#FF007F] shadow-sm"
                  style={{ left: `${point[0] * 100}%`, top: `${point[1] * 100}%` }}
                >
                  <Crosshair size={12} />
                </span>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="flex flex-col items-center gap-2 text-center text-muted-foreground transition-colors hover:text-foreground"
            >
              <Upload size={22} />
              <span className="text-[13px] font-medium">
                {zh ? "点击或拖入图片" : "Click or drop photo here"}
              </span>
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-border bg-secondary/50 px-4 py-3.5 text-[13px]">
        <div className="max-w-2xl space-y-1">
          <p className="font-medium text-foreground">
            {zh
              ? "什么是「AI 生图防漂移对比」？"
              : "What is AI Drift Diff?"}
          </p>
          <p className="leading-relaxed text-ink-secondary">
            {zh
              ? "当你用 Midjourney、Flux 或 Photoroom 把实拍图做成 AI 场景图后，将实拍原图放左侧、AI 成图放右侧：本地即时计算主体色差（ΔE00）与构图相似度，还可调用 BYOK 视觉模型逐字核对包装印刷文字、Logo 畸变与凭空增删配件，防止买家因“货不对板”退货。"
              : "After generating AI lifestyle renders with Midjourney, Flux, or Photoroom, drop the real photo on the left and AI render on the right. Measures subject color shift (CIEDE2000 ΔE00) locally and optionally checks packaging text typos, logo warp, and hallucinated parts via BYOK."}
          </p>
        </div>
        <Button variant="secondary" size="xs" className="shrink-0" onClick={() => void loadDemoPair()}>
          {zh ? "载入演示对比组" : "Load demo pair"}
        </Button>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {renderSlot("original", original, origPoint, setOrigPoint, origInput)}
        {renderSlot("generated", generated, genPoint, setGenPoint, genInput)}
      </div>

      {localResult && (
        <div className="grid gap-4 md:grid-cols-3">
          <div className="zone-card-summary space-y-2 rounded-2xl p-5">
            <p className="text-[12px] font-medium text-muted-foreground">
              {zh ? "主体 CIEDE2000 色差 (ΔE00)" : "Subject Color Drift (CIEDE2000 ΔE00)"}
            </p>
            <div className="flex items-baseline gap-2">
              <span
                className={cn(
                  "tnum font-mono text-[32px] font-medium leading-none",
                  localResult.colorSeverity === "error"
                    ? "text-error"
                    : localResult.colorSeverity === "warning"
                      ? "text-warning"
                      : "text-success",
                )}
              >
                {localResult.deltaE.toFixed(1)}
              </span>
              <span className="text-[12px] text-muted-foreground">
                {localResult.colorSeverity === "error"
                  ? zh
                    ? "明显偏色 (>10)"
                    : "High color shift (>10)"
                  : localResult.colorSeverity === "warning"
                    ? zh
                      ? "轻微偏色 (5–10)"
                      : "Noticeable shift (5–10)"
                    : zh
                      ? "色差安全 (≤5)"
                      : "Within tolerance (≤5)"}
              </span>
            </div>
            <div className="flex items-center gap-3 pt-1 font-mono text-[11px] text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="h-3.5 w-3.5 rounded-full border border-border"
                  style={{ backgroundColor: rgbCss(localResult.originalDominantRgb) }}
                />
                {localResult.originalDominantRgb.join(",")}
              </span>
              <span>→</span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="h-3.5 w-3.5 rounded-full border border-border"
                  style={{ backgroundColor: rgbCss(localResult.generatedDominantRgb) }}
                />
                {localResult.generatedDominantRgb.join(",")}
              </span>
            </div>
          </div>

          <div className="zone-card-local-ml space-y-2 rounded-2xl p-5">
            <p className="text-[12px] font-medium text-muted-foreground">
              {zh ? "结构特征余弦相似度" : "Structural Similarity"}
            </p>
            <div className="flex items-baseline gap-2">
              <span className="tnum font-mono text-[32px] font-medium leading-none text-foreground">
                {(localResult.structuralSimilarity * 100).toFixed(1)}%
              </span>
            </div>
            <p className="text-[12px] text-ink-secondary">
              {zh
                ? `采样模式：${localResult.samplingMode === "point" ? "手动点击取色" : "自动前景主色"}`
                : `Sampling: ${localResult.samplingMode === "point" ? "Manual point" : "Auto foreground"}`}
            </p>
          </div>

          <div className="zone-card-ai-vision flex flex-col justify-between space-y-3 rounded-2xl p-5">
            <div>
              <p className="text-[12px] text-muted-foreground">
                {zh ? "包装文字与 Logo 逐字核对（需 AI Key）" : "Packaging Text & Logo Check (AI Key)"}
              </p>
              <p className="mt-1 text-[12px] text-ink-secondary">
                {zh
                  ? "用你自己的视觉模型逐字对比两张图上的包装印刷字、容量数字、Logo 变形与凭空增删的配件。"
                  : "Use your own vision model to compare packaging print, capacity numbers, logo warp, and hallucinated parts."}
              </p>
            </div>
            <Button
              variant="primary"
              size="sm"
              className="w-full rounded-full"
              disabled={vlmBusy}
              onClick={() => void handleRunVlmDiff()}
            >
              <Sparkles size={14} />
              {vlmBusy
                ? zh
                  ? "正在比对双图…"
                  : "Comparing images…"
                : zh
                  ? "AI 逐字核对包装文字与 Logo"
                  : "AI Check Packaging Text & Logo"}
            </Button>
          </div>
        </div>
      )}

      {vlmResult && (
        <div className="divide-y divide-border rounded-2xl border border-border bg-card">
          <div className="p-5">
            <h3 className="text-[14px] font-medium text-foreground">
              {zh ? "包装文字逐字 Diff" : "Packaging Text Diff"}
            </h3>
            {vlmResult.packaging_text_errors.length === 0 ? (
              <p className="mt-2 flex items-center gap-1.5 text-[13px] text-success">
                <CheckCircle2 size={15} />
                {zh ? "未发现包装文字拼写或容量数字错误。" : "No packaging text or capacity errors detected."}
              </p>
            ) : (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-[13px]">
                  <thead>
                    <tr className="border-b border-border text-[12px] text-muted-foreground">
                      <th className="py-2 pr-4 font-medium">{zh ? "实拍原文" : "Original"}</th>
                      <th className="py-2 pr-4 font-medium">{zh ? "AI 生成文字" : "AI Generated"}</th>
                      <th className="py-2 font-medium">{zh ? "级别" : "Severity"}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border font-mono text-[12px]">
                    {vlmResult.packaging_text_errors.map((err, i) => (
                      <tr key={i}>
                        <td className="py-2 pr-4 text-foreground">{err.original}</td>
                        <td className="py-2 pr-4 text-error">{err.generated}</td>
                        <td className="py-2 uppercase text-error">{err.severity}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="grid gap-4 p-5 sm:grid-cols-2">
            <div>
              <h4 className="text-[13px] font-medium text-foreground">
                {zh ? "Logo 保真度" : "Logo Fidelity"}
              </h4>
              <p
                className={cn(
                  "mt-1.5 text-[13px]",
                  vlmResult.logo_distortion_detected ? "text-error" : "text-success",
                )}
              >
                {vlmResult.logo_distortion_detected
                  ? zh
                    ? "检测到 Logo 畸变或笔画变形"
                    : "Logo distortion detected"
                  : zh
                    ? "Logo 轮廓保持一致"
                    : "Logo appears consistent"}
              </p>
              {vlmResult.logo_notes && (
                <p className="mt-1 text-[12px] text-ink-secondary">{vlmResult.logo_notes}</p>
              )}
            </div>

            <div>
              <h4 className="text-[13px] font-medium text-foreground">
                {zh ? "凭空增删配件 / 结构变更" : "Hallucinated or Missing Parts"}
              </h4>
              {vlmResult.hallucinated_or_missing_parts.length === 0 ? (
                <p className="mt-1.5 text-[13px] text-success">
                  {zh ? "未发现多余或缺失组件" : "No hallucinated or missing parts reported"}
                </p>
              ) : (
                <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[13px] text-warning">
                  {vlmResult.hallucinated_or_missing_parts.map((part, idx) => (
                    <li key={idx}>{part}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      <p className="flex items-start gap-2 rounded-xl bg-secondary/60 px-4 py-3 text-[12px] leading-relaxed text-muted-foreground">
        <AlertTriangle size={14} className="mt-0.5 shrink-0" />
        <span>
          {zh
            ? "QA 能力边界提示：对于高反光金属/玻璃材质、透明液体、极微小成分表字号以及灯芯绒/针织等细密纹理，自动差分可能存在误差，建议运营在 100% 缩放下执行人工终审。"
            : "QA boundary notice: For high-glare metal/glass, transparent liquids, tiny ingredient print, and fine knit textures, automated diff may miss subtle artifacts. Always perform a 100% zoom human review before publishing."}
        </span>
      </p>
    </div>
  );
}
