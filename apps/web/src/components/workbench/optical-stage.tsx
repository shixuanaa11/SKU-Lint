"use client";

import { useEffect, useRef, useState } from "react";
import type { ImageAuditReport } from "@skulint/core";
import { useI18n } from "@/lib/i18n/provider";
import { UI_COPY } from "@/lib/i18n/ui";
import { cn } from "@/lib/utils";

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
  const copy = UI_COPY[locale].stage;
  const region = useRef<HTMLDivElement>(null);
  const original = useRef<HTMLCanvasElement>(null);
  const heat = useRef<HTMLCanvasElement>(null);
  const [dimensions, setDimensions] = useState({ width: 1600, height: 1600 });
  const [available, setAvailable] = useState({ width: 420, height: 420 });
  const [pixel, setPixel] = useState<{ x: number; y: number; rgb: number[] } | null>(null);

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
  const box = report?.metrics.subjectBoundingBox;

  return (
    <div className="optical-stage bg-optical-stage relative h-[min(66vh,620px)] min-h-[440px] w-full overflow-hidden rounded-2xl border border-border">
      <div
        ref={region}
        className="absolute inset-x-8 bottom-24 top-8 flex items-center justify-center sm:inset-x-14 sm:top-10"
      >
        <div
          className="relative overflow-hidden rounded-lg bg-white shadow-[0_1px_4px_rgba(0,0,0,0.06)] transition-transform duration-300 ease-out"
          style={{ width: dimensions.width * scale, height: dimensions.height * scale }}
        >
          <canvas
            ref={original}
            aria-label={file ? copy.imageAlt(file.name) : copy.loadingAlt}
            className={cn(
              "h-full w-full",
              overlays.includes("crosshair") ? "cursor-crosshair" : "cursor-default",
            )}
            onPointerMove={(event) => {
              const canvas = original.current;
              if (!canvas || !file) return;
              const rect = canvas.getBoundingClientRect();
              const x = Math.max(
                0,
                Math.min(
                  canvas.width - 1,
                  Math.floor(((event.clientX - rect.left) / rect.width) * canvas.width),
                ),
              );
              const y = Math.max(
                0,
                Math.min(
                  canvas.height - 1,
                  Math.floor(((event.clientY - rect.top) / rect.height) * canvas.height),
                ),
              );
              const data = canvas.getContext("2d")?.getImageData(x, y, 1, 1).data;
              if (data) setPixel({ x, y, rgb: Array.from(data).slice(0, 3) });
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
                  "h-8 rounded-full px-3.5 text-[13px] font-medium transition-all duration-150",
                  active
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "text-ink-secondary hover:bg-[var(--hover-fill)] hover:text-foreground",
                )}
              >
                {label}
              </button>
            );
          })}

          <span className="mx-1.5 hidden h-4 w-px bg-border sm:block" aria-hidden="true" />

          <span
            aria-label={copy.rgbAria}
            className="hidden px-2.5 font-mono text-[12px] text-muted-foreground sm:inline"
          >
            {pixel ? `RGB ${pixel.rgb.join(", ")}` : copy.hoverRgb}
          </span>
        </div>
      </div>
    </div>
  );
}
