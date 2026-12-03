"use client";

import { useEffect, useRef, useState } from "react";
import type { ImageAuditReport } from "@skulint/core";
import { useI18n } from "@/lib/i18n/provider";
import { UI_COPY } from "@/lib/i18n/ui";
import { cn } from "@/lib/utils";

type CropRatio = "1:1" | "4:3" | "3:4" | "5:4";

const CROP_RATIOS: Array<{ id: CropRatio; value: number }> = [
  { id: "1:1", value: 1 },
  { id: "4:3", value: 4 / 3 },
  { id: "3:4", value: 3 / 4 },
  { id: "5:4", value: 5 / 4 },
];

export function OpticalStage({
  file,
  report,
  heatmap,
  overlays,
  onOverlays,
  busy = false,
}: {
  file: File | null;
  report: ImageAuditReport | null;
  heatmap: ImageData | null;
  overlays: string[];
  onOverlays: (values: string[]) => void;
  busy?: boolean;
}) {
  const { locale } = useI18n();
  const zh = locale === "zh";
  const copy = UI_COPY[locale].stage;
  const region = useRef<HTMLDivElement>(null);
  const original = useRef<HTMLCanvasElement>(null);
  const heat = useRef<HTMLCanvasElement>(null);
  const loupeCanvas = useRef<HTMLCanvasElement>(null);

  const [dimensions, setDimensions] = useState({ width: 1600, height: 1600 });
  const [available, setAvailable] = useState({ width: 420, height: 420 });
  const [cropRatio, setCropRatio] = useState<CropRatio>("4:3");
  const [pixel, setPixel] = useState<{
    x: number;
    y: number;
    viewX: number;
    viewY: number;
    rgb: number[];
  } | null>(null);

  useEffect(() => {
    if (!region.current) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) {
        setAvailable({
          width: entry.contentRect.width,
          height: entry.contentRect.height,
        });
      }
    });
    observer.observe(region.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!file) return;
    let cancelled = false;
    setPixel(null);
    void createImageBitmap(file)
      .then((bitmap) => {
        if (!cancelled && original.current) {
          const canvas = original.current;
          canvas.width = bitmap.width;
          canvas.height = bitmap.height;
          canvas.getContext("2d", { willReadFrequently: true })?.drawImage(bitmap, 0, 0);
          setDimensions({ width: bitmap.width, height: bitmap.height });
        }
        bitmap.close();
      })
      .catch(() => {
        /* Invalid images are reported in the audit panel. */
      });
    return () => {
      cancelled = true;
    };
  }, [file]);

  useEffect(() => {
    if (!heat.current) return;
    const canvas = heat.current;
    canvas.width = heatmap?.width ?? 1;
    canvas.height = heatmap?.height ?? 1;
    if (heatmap) canvas.getContext("2d")?.putImageData(heatmap, 0, 0);
  }, [heatmap]);

  const showLoupe = overlays.includes("loupe");
  const showMargin = overlays.includes("margin");
  const showCrop = overlays.includes("crop");

  useEffect(() => {
    if (!showLoupe || !pixel || !original.current || !loupeCanvas.current) return;
    const src = original.current;
    const dst = loupeCanvas.current;
    const ctx = dst.getContext("2d");
    if (!ctx) return;

    const patchSize = 28;
    const half = Math.floor(patchSize / 2);
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, dst.width, dst.height);
    ctx.drawImage(
      src,
      pixel.x - half,
      pixel.y - half,
      patchSize,
      patchSize,
      0,
      0,
      dst.width,
      dst.height,
    );
    // Center pixel reticle
    const cell = dst.width / patchSize;
    const center = half * cell;
    ctx.strokeStyle = "#FF007F";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(center, center, cell, cell);
  }, [pixel, showLoupe]);

  const toggleOverlay = (key: string) => {
    if (overlays.includes(key)) {
      onOverlays(overlays.filter((item) => item !== key));
    } else {
      onOverlays([...overlays, key]);
    }
  };

  const scale = Math.max(
    0,
    Math.min(available.width / dimensions.width, available.height / dimensions.height),
  );
  const stageWidth = dimensions.width * scale;
  const stageHeight = dimensions.height * scale;
  const box = report?.metrics.subjectBoundingBox;

  // Compute Etsy dynamic crop box centered on the image
  const targetRatio = CROP_RATIOS.find((item) => item.id === cropRatio)?.value ?? 1;
  const imageRatio = dimensions.height > 0 ? dimensions.width / dimensions.height : 1;
  let cropW = 100;
  let cropH = 100;
  if (imageRatio > targetRatio) {
    cropW = (targetRatio / imageRatio) * 100;
  } else {
    cropH = (imageRatio / targetRatio) * 100;
  }
  const cropLeft = (100 - cropW) / 2;
  const cropTop = (100 - cropH) / 2;

  const activeHint = overlays.includes("crop")
    ? zh
      ? "暗色遮罩外 = Etsy 搜索列表可能裁掉的区域，点击右上角可切换 1:1 / 4:3 / 3:4 / 5:4。"
      : "Dimmed area may be cropped on Etsy search grids. Switch aspect ratios at top-right."
    : overlays.includes("loupe")
      ? zh
        ? "4× 放大镜已开启：移动鼠标到商品边缘，查看抠图灰边光晕并读取真实 RGB。"
        : "4× Loupe active: hover product edges to inspect gray cutout halos and exact RGB values."
      : overlays.includes("margin")
        ? zh
          ? "红线框 = 外围 1px（Amazon）与 2.5%（Walmart）纯白安全白边，阴影或主体不可压线。"
          : "Red border = Amazon 1px frame & Walmart 2.5% pure-white safe margin."
        : overlays.includes("fill")
          ? zh
            ? "虚线框 = 识别到的商品主体范围（Amazon 建议 ≥85%，GMC 要求 ≥75%）。"
            : "Dashed box = detected product bounds (Amazon recommends ≥85%, GMC requires ≥75%)."
          : overlays.includes("heatmap")
            ? zh
              ? "品红色区域 = 背景不是纯白 RGB(255,255,255)，平台机审会判定白底不合格。"
              : "Magenta pixels = background is not pure RGB(255,255,255) and may trigger suppression."
            : zh
              ? "悬停图片任意位置读取真实 RGB；点击下方按钮可叠加纯白热力图、占比框与安全白边。"
              : "Hover anywhere to inspect exact RGB values, or toggle diagnostic overlays below.";

  return (
    <div className="optical-stage bg-optical-stage relative h-[min(66vh,620px)] min-h-[440px] w-full overflow-hidden rounded-[18px] border border-border/70">
      <div className="pointer-events-none absolute left-4 top-3.5 z-20 max-w-[75%]">
        <span className="glass-hud inline-block rounded-full px-3 py-1 text-[11.5px] leading-snug text-ink-secondary">
          {activeHint}
        </span>
      </div>

      {showCrop && (
        <div className="absolute right-4 top-4 z-20 flex items-center gap-1 rounded-full border border-border bg-background/90 p-1 backdrop-blur-md">
          <span className="px-2 text-[11px] font-medium text-muted-foreground">
            {zh ? "Etsy 裁切" : "Etsy Crop"}
          </span>
          {CROP_RATIOS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setCropRatio(item.id)}
              className={cn(
                "h-6 rounded-full px-2 font-mono text-[11px] transition-colors",
                cropRatio === item.id
                  ? "bg-primary font-medium text-primary-foreground"
                  : "text-ink-secondary hover:bg-[var(--hover-fill)] hover:text-foreground",
              )}
            >
              {item.id}
            </button>
          ))}
        </div>
      )}

      <div
        ref={region}
        className="absolute inset-x-8 bottom-24 top-8 flex items-center justify-center sm:inset-x-14 sm:top-10"
      >
        <div
          className="relative overflow-hidden rounded-lg bg-white shadow-[0_1px_4px_rgba(0,0,0,0.06)] transition-transform duration-300 ease-out"
          style={{ width: stageWidth, height: stageHeight }}
        >
          <canvas
            ref={original}
            aria-label={file ? copy.imageAlt(file.name) : copy.loadingAlt}
            className={cn(
              "h-full w-full",
              overlays.includes("crosshair") || showLoupe ? "cursor-crosshair" : "cursor-default",
            )}
            onPointerLeave={() => setPixel(null)}
            onPointerMove={(event) => {
              const canvas = original.current;
              if (!canvas || !file) return;
              const rect = canvas.getBoundingClientRect();
              const viewX = event.clientX - rect.left;
              const viewY = event.clientY - rect.top;
              const x = Math.max(
                0,
                Math.min(
                  canvas.width - 1,
                  Math.floor((viewX / rect.width) * canvas.width),
                ),
              );
              const y = Math.max(
                0,
                Math.min(
                  canvas.height - 1,
                  Math.floor((viewY / rect.height) * canvas.height),
                ),
              );
              const data = canvas.getContext("2d")?.getImageData(x, y, 1, 1).data;
              if (data) {
                setPixel({
                  x,
                  y,
                  viewX,
                  viewY,
                  rgb: Array.from(data).slice(0, 3),
                });
              }
            }}
          />

          <canvas
            ref={heat}
            aria-label={copy.heatmap}
            className={cn(
              "pointer-events-none absolute inset-0 h-full w-full transition-opacity duration-200",
              overlays.includes("heatmap") ? "opacity-55" : "opacity-0",
            )}
          />

          {box && (
            <div
              className={cn(
                "pointer-events-none absolute border border-dashed border-foreground/75 bg-foreground/[0.03] transition-opacity duration-200",
                overlays.includes("fill") ? "opacity-100" : "opacity-0",
              )}
              style={{
                left: `${box[0] * 100}%`,
                top: `${box[1] * 100}%`,
                width: `${box[2] * 100}%`,
                height: `${box[3] * 100}%`,
              }}
            >
              <span className="glass-hud absolute -top-7 left-0 whitespace-nowrap rounded-full px-2.5 py-0.5 font-mono text-[12px] text-foreground">
                {copy.fillPct(((report?.metrics.subjectFillRatio ?? 0) * 100).toFixed(1))}
              </span>
            </div>
          )}

          {showMargin && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
            >
              <div className="absolute inset-0 border border-[#FF007F]/80" />
              <div
                className="absolute border border-dashed border-red-500/85"
                style={{
                  inset: "2.5%",
                }}
              >
                <span className="glass-hud absolute left-1.5 top-1.5 rounded-full px-2 py-0.5 font-mono text-[10px] text-red-600 dark:text-red-400">
                  {zh ? "2.5% 安全白边" : "2.5% safe margin"}
                </span>
              </div>
            </div>
          )}

          {showCrop && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
            >
              <div
                className="absolute border-2 border-white shadow-[0_0_0_9999px_rgba(0,0,0,0.48)]"
                style={{
                  left: `${cropLeft}%`,
                  top: `${cropTop}%`,
                  width: `${cropW}%`,
                  height: `${cropH}%`,
                }}
              >
                <span className="absolute left-2 top-2 rounded bg-black/75 px-1.5 py-0.5 font-mono text-[10px] text-white">
                  Etsy {cropRatio}
                </span>
              </div>
            </div>
          )}

          {showLoupe && pixel && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute z-30 overflow-hidden rounded-xl border border-foreground/25 bg-background shadow-lg"
              style={{
                width: 112,
                left: Math.min(Math.max(8, pixel.viewX + 18), Math.max(8, stageWidth - 122)),
                top: Math.min(Math.max(8, pixel.viewY - 120), Math.max(8, stageHeight - 138)),
              }}
            >
              <canvas ref={loupeCanvas} width={112} height={112} className="block h-[112px] w-[112px]" />
              <div className="border-t border-border bg-background/95 px-2 py-1 text-center font-mono text-[10px] text-foreground">
                4× · {pixel.rgb.join(",")}
              </div>
            </div>
          )}

          {busy && (
            <div
              aria-hidden="true"
              className="scan-beam pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-transparent via-sky-400/20 to-transparent"
            />
          )}
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-5 flex justify-center px-4">
        <div
          role="toolbar"
          aria-label={copy.controlsAria}
          className="glass-hud flex flex-wrap items-center justify-center gap-1 rounded-full p-1.5 transition-shadow duration-200"
        >
          {(
            [
              ["heatmap", copy.heatmap],
              ["fill", copy.fill],
              ["margin", zh ? "安全边" : "Margin"],
              ["loupe", zh ? "4×放大镜" : "4× Loupe"],
              ["crop", zh ? "Etsy裁切" : "Crop"],
              ["crosshair", copy.inspect],
            ] as const
          ).map(([key, label]) => {
            const active = overlays.includes(key);
            return (
              <button
                key={key}
                type="button"
                aria-pressed={active}
                onClick={() => toggleOverlay(key)}
                className={cn(
                  "h-8 rounded-full px-3 text-[12px] font-medium transition-all duration-150",
                  active
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "text-ink-secondary hover:bg-[var(--hover-fill)] hover:text-foreground",
                )}
              >
                {label}
              </button>
            );
          })}

          <span className="mx-1 hidden h-4 w-px bg-border sm:block" aria-hidden="true" />

          <span
            aria-label={copy.rgbAria}
            className="hidden px-2 font-mono text-[12px] text-muted-foreground sm:inline"
          >
            {pixel ? `RGB ${pixel.rgb.join(", ")}` : copy.hoverRgb}
          </span>
        </div>
      </div>
    </div>
  );
}
