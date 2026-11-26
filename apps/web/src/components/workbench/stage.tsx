"use client";

import * as React from "react";
import Image from "next/image";
import { formatBytes, formatLabel, type ImageAuditReport } from "@skulint/core";
import {
  BoundingBox,
  Crop,
  FrameCorners,
  GridFour,
  MagnifyingGlass,
  ShieldCheck,
  UploadSimple,
} from "@phosphor-icons/react";
import { PrivacyBadge } from "@/components/privacy-badge";
import { Button } from "@/components/ui/button";
import { SAMPLE_IMAGES } from "@/lib/samples";
import { cn } from "@/lib/utils";

export type OverlayKey = "heatmap" | "fill" | "margin" | "magnifier" | "crop";

export interface OverlayState {
  heatmap: boolean;
  fill: boolean;
  margin: boolean;
  magnifier: boolean;
  crop: boolean;
}

export interface StageEntry {
  id: string;
  file: File;
  url: string;
  name: string;
  status: "queued" | "analyzing" | "done" | "error";
  report: ImageAuditReport | null;
  heatmap: ImageData | null;
  error?: string;
}

const OVERLAY_CONTROLS: Array<{
  key: OverlayKey;
  label: string;
  icon: React.ComponentType<{ size?: number; weight?: "regular" | "bold" | "fill"; className?: string }>;
}> = [
  { key: "heatmap", label: "Heatmap", icon: GridFour },
  { key: "fill", label: "Fill", icon: BoundingBox },
  { key: "margin", label: "Margin", icon: FrameCorners },
  { key: "magnifier", label: "Lens", icon: MagnifyingGlass },
  { key: "crop", label: "1:1 crop", icon: Crop },
];

export function Stage({
  entry,
  overlays,
  onToggleOverlay,
  onFiles,
  onLoadSample,
  busy,
}: {
  entry: StageEntry | null;
  overlays: OverlayState;
  onToggleOverlay: (key: OverlayKey) => void;
  onFiles: (files: File[]) => void;
  onLoadSample: (id: string) => void;
  busy: boolean;
}) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const wrapperRef = React.useRef<HTMLDivElement>(null);
  const imageRef = React.useRef<HTMLImageElement>(null);
  const overlayRef = React.useRef<HTMLCanvasElement>(null);
  const heatCanvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const lensRef = React.useRef<HTMLDivElement>(null);
  const lensLabelRef = React.useRef<HTMLSpanElement>(null);
  const sampleCanvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [available, setAvailable] = React.useState({ width: 0, height: 0 });
  const [dragging, setDragging] = React.useState(false);

  React.useEffect(() => {
    const element = containerRef.current;
    if (!element) return;
    const measure = () => {
      const rect = element.getBoundingClientRect();
      setAvailable({ width: rect.width, height: rect.height });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const report = entry?.report ?? null;
  const aspect = report && report.dimensions.height > 0
    ? report.dimensions.width / report.dimensions.height
    : 1;

  const geometry = React.useMemo(() => {
    const pad = 24;
    const maxWidth = Math.max(0, available.width - pad * 2);
    const maxHeight = Math.max(0, available.height - pad * 2);
    if (maxWidth <= 0 || maxHeight <= 0) return { width: 0, height: 0 };
    let width = maxWidth;
    let height = width / aspect;
    if (height > maxHeight) {
      height = maxHeight;
      width = height * aspect;
    }
    return { width, height };
  }, [available, aspect]);

  // Build a cached offscreen canvas for the heatmap data.
  React.useEffect(() => {
    const heatmap = entry?.heatmap;
    if (!heatmap) {
      heatCanvasRef.current = null;
      return;
    }
    const canvas = document.createElement("canvas");
    canvas.width = heatmap.width;
    canvas.height = heatmap.height;
    const context = canvas.getContext("2d");
    if (!context) return;
    context.putImageData(heatmap, 0, 0);
    heatCanvasRef.current = canvas;
  }, [entry?.heatmap]);

  const drawOverlays = React.useCallback(() => {
    const canvas = overlayRef.current;
    if (!canvas || geometry.width <= 0 || geometry.height <= 0) return;
    const dpr = window.devicePixelRatio || 1;
    const width = geometry.width;
    const height = geometry.height;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    const context = canvas.getContext("2d");
    if (!context) return;
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    context.clearRect(0, 0, width, height);

    if (overlays.heatmap && heatCanvasRef.current) {
      context.save();
      context.globalAlpha = 0.55;
      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = "high";
      context.drawImage(heatCanvasRef.current, 0, 0, width, height);
      context.restore();
    }

    const box = report?.metrics.subjectBoundingBox;
    if (overlays.fill && box) {
      const x = box[0] * width;
      const y = box[1] * height;
      const w = box[2] * width;
      const h = box[3] * height;
      context.save();
      context.fillStyle = "rgba(124,136,232,0.08)";
      context.fillRect(x, y, w, h);
      context.strokeStyle = "#7C88E8";
      context.lineWidth = 1.5;
      context.setLineDash([6, 4]);
      context.strokeRect(x + 0.75, y + 0.75, Math.max(0, w - 1.5), Math.max(0, h - 1.5));
      context.restore();
    }

    if (overlays.margin) {
      const inset = Math.min(width, height) * 0.025;
      const hasEdgeIssue = report?.issues.some(
        (issue) => issue.ruleId === "px_edge_touch" || issue.ruleId === "px_pure_white",
      );
      context.save();
      if (hasEdgeIssue) {
        context.fillStyle = "rgba(242,85,90,0.10)";
        context.fillRect(0, 0, width, inset);
        context.fillRect(0, height - inset, width, inset);
        context.fillRect(0, inset, inset, height - inset * 2);
        context.fillRect(width - inset, inset, inset, height - inset * 2);
        context.strokeStyle = "#F2555A";
      } else {
        context.strokeStyle = "rgba(255,255,255,0.55)";
      }
      context.lineWidth = 1;
      context.setLineDash([4, 4]);
      context.strokeRect(
        inset + 0.5,
        inset + 0.5,
        Math.max(0, width - inset * 2 - 1),
        Math.max(0, height - inset * 2 - 1),
      );
      context.restore();
    }

    if (overlays.crop) {
      const size = Math.min(width, height);
      const x = (width - size) / 2;
      const y = (height - size) / 2;
      context.save();
      context.fillStyle = "rgba(0,0,0,0.55)";
      context.fillRect(0, 0, width, y);
      context.fillRect(0, y + size, width, height - y - size);
      context.fillRect(0, y, x, size);
      context.fillRect(x + size, y, width - x - size, size);
      context.strokeStyle = "rgba(255,255,255,0.8)";
      context.lineWidth = 1;
      context.setLineDash([5, 5]);
      context.strokeRect(x + 0.5, y + 0.5, size - 1, size - 1);
      context.restore();
    }
  }, [geometry, overlays, report]);

  React.useEffect(() => {
    drawOverlays();
  }, [drawOverlays, entry?.id, entry?.status]);

  React.useEffect(() => {
    const lens = lensRef.current;
    if (lens && !overlays.magnifier) lens.style.display = "none";
  }, [overlays.magnifier]);

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!overlays.magnifier) return;
    const wrapper = wrapperRef.current;
    const image = imageRef.current;
    const lens = lensRef.current;
    if (!wrapper || !image || !lens) return;

    const rect = wrapper.getBoundingClientRect();
    const x = Math.min(Math.max(event.clientX - rect.left, 0), rect.width);
    const y = Math.min(Math.max(event.clientY - rect.top, 0), rect.height);
    const lensSize = 132;
    const zoom = 4;

    lens.style.display = "block";
    lens.style.left = `${x - lensSize / 2}px`;
    lens.style.top = `${y - lensSize / 2}px`;
    lens.style.backgroundSize = `${rect.width * zoom}px ${rect.height * zoom}px`;
    lens.style.backgroundPosition = `${lensSize / 2 - x * zoom}px ${lensSize / 2 - y * zoom}px`;

    let sampler = sampleCanvasRef.current;
    if (!sampler) {
      sampler = document.createElement("canvas");
      sampler.width = 1;
      sampler.height = 1;
      sampleCanvasRef.current = sampler;
    }
    const context = sampler.getContext("2d", { willReadFrequently: true });
    if (!context) return;
    const naturalWidth = image.naturalWidth;
    const naturalHeight = image.naturalHeight;
    const sx = Math.min(naturalWidth - 1, Math.max(0, Math.round((x / rect.width) * naturalWidth)));
    const sy = Math.min(naturalHeight - 1, Math.max(0, Math.round((y / rect.height) * naturalHeight)));
    try {
      context.drawImage(image, sx, sy, 1, 1, 0, 0, 1, 1);
      const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
      if (lensLabelRef.current) {
        lensLabelRef.current.textContent = `RGB ${r} ${g} ${b}`;
      }
    } catch {
      // Tainted canvas cannot happen for same-origin object URLs.
    }
  };

  const hideLens = () => {
    if (lensRef.current) lensRef.current.style.display = "none";
  };

  const acceptFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    onFiles(Array.from(files));
  };

  const handleDrop = async (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    const files = await collectDroppedFiles(event.dataTransfer);
    if (files.length > 0) onFiles(files);
  };

  const box = report?.metrics.subjectBoundingBox;

  return (
    <div
      className="relative flex min-h-0 flex-1 flex-col"
      onDragEnter={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={(event) => {
        if (event.currentTarget.contains(event.relatedTarget as Node)) return;
        setDragging(false);
      }}
      onDrop={(event) => {
        void handleDrop(event);
      }}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        multiple
        className="sr-only"
        aria-label="Choose product images"
        onChange={(event) => {
          acceptFiles(event.target.files);
          event.target.value = "";
        }}
      />

      <div className="relative min-h-0 flex-1 px-4 pt-4 sm:px-5">
        <div
          ref={containerRef}
          className="relative flex h-full min-h-[320px] items-center justify-center overflow-hidden rounded-lg border border-line bg-[#0B0C0E]"
        >
          {!entry ? (
            <EmptyStage onBrowse={() => fileInputRef.current?.click()} onLoadSample={onLoadSample} />
          ) : (
            <div
              ref={wrapperRef}
              className={cn(
                "relative select-none",
                overlays.magnifier && "cursor-crosshair",
              )}
              style={{ width: geometry.width, height: geometry.height }}
              onPointerMove={handlePointerMove}
              onPointerLeave={hideLens}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                ref={imageRef}
                src={entry.url}
                alt={`Product image ${entry.name}`}
                className="h-full w-full object-contain"
                draggable={false}
              />
              <canvas
                ref={overlayRef}
                className="pointer-events-none absolute inset-0"
                aria-hidden="true"
              />

              {box && overlays.fill ? (
                <span
                  className="pointer-events-none absolute rounded-[3px] border border-accent-bright/40 bg-canvas/90 px-1.5 py-0.5 font-mono text-[10px] text-accent-bright"
                  style={{
                    left: Math.min(
                      Math.max(box[0] * geometry.width, 0),
                      Math.max(0, geometry.width - 80),
                    ),
                    top: Math.max(0, box[1] * geometry.height - 24),
                  }}
                >
                  {Math.round(report?.metrics.subjectFillRatio! * 100)}% fill
                </span>
              ) : null}

              {overlays.margin ? (
                <span className="pointer-events-none absolute left-2 top-2 rounded-[3px] border border-line bg-canvas/90 px-1.5 py-0.5 font-mono text-[10px] text-ink-secondary">
                  2.5% margin
                </span>
              ) : null}

              {overlays.crop ? (
                <span className="pointer-events-none absolute left-1/2 top-3 -translate-x-1/2 rounded-[3px] border border-line bg-canvas/90 px-2 py-1 font-mono text-[10px] text-ink-secondary">
                  1:1 crop preview
                </span>
              ) : null}

              <div
                ref={lensRef}
                className="pointer-events-none absolute z-20 hidden h-[132px] w-[132px] overflow-visible rounded-full border-2 border-line-strong bg-no-repeat shadow-[0_16px_40px_rgba(0,0,0,0.65)]"
                style={{ backgroundImage: `url("${entry.url}")` }}
                aria-hidden="true"
              >
                <span
                  ref={lensLabelRef}
                  className="absolute left-1/2 top-full mt-2 -translate-x-1/2 whitespace-nowrap rounded-[4px] border border-line bg-canvas/95 px-2 py-1 font-mono text-[10px] text-ink"
                >
                  RGB
                </span>
              </div>

              {entry.status === "analyzing" ? (
                <div className="absolute inset-0 flex items-center justify-center bg-black/35 backdrop-blur-[1px]">
                  <div className="flex items-center gap-2 rounded-full border border-line bg-panel px-3 py-1.5 text-[11px] text-ink-secondary">
                    <span className="h-3 w-3 animate-spin rounded-full border border-line-strong border-t-accent" />
                    Reading pixels
                  </div>
                </div>
              ) : null}
            </div>
          )}

          {dragging ? (
            <div className="pointer-events-none absolute inset-2 z-30 flex items-center justify-center rounded-md border border-dashed border-accent bg-accent-soft/60 backdrop-blur-sm">
              <div className="flex items-center gap-2 rounded-md border border-line bg-panel px-3 py-2 text-[12px] text-ink">
                <UploadSimple size={16} className="text-accent-bright" aria-hidden="true" />
                Drop to inspect
              </div>
            </div>
          ) : null}
        </div>
      </div>

      <div className="flex items-center gap-2 px-4 py-3 sm:px-5">
        <div className="scroll-thin flex min-w-0 flex-1 items-center gap-1 overflow-x-auto">
          {OVERLAY_CONTROLS.map((control) => {
            const Icon = control.icon;
            const active = overlays[control.key];
            const disabled =
              !entry ||
              (control.key === "heatmap" && !entry.heatmap) ||
              busy;
            return (
              <button
                key={control.key}
                type="button"
                aria-pressed={active}
                disabled={disabled}
                onClick={() => onToggleOverlay(control.key)}
                className={cn(
                  "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md border px-2 text-[11px] transition-colors sm:h-7",
                  active
                    ? "border-accent/40 bg-accent-soft text-accent-bright"
                    : "border-transparent text-ink-muted hover:border-line hover:bg-white/[0.03] hover:text-ink-secondary",
                  disabled && "pointer-events-none opacity-40",
                )}
              >
                <Icon size={13} weight={active ? "fill" : "regular"} aria-hidden="true" />
                {control.label}
              </button>
            );
          })}
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-2">
          <PrivacyBadge label="Local engine" className="hidden sm:inline-flex" />
          <span className="hidden font-mono text-[10px] uppercase tracking-[0.06em] text-ink-faint sm:inline">
            Fit
          </span>
        </div>
      </div>

      <StatusBar entry={entry} busy={busy} />
    </div>
  );
}

function EmptyStage({
  onBrowse,
  onLoadSample,
}: {
  onBrowse: () => void;
  onLoadSample: (id: string) => void;
}) {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center px-6 py-8 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-line bg-raised">
        <UploadSimple size={22} className="text-ink-secondary" aria-hidden="true" />
      </div>
      <h2 className="mt-5 text-[19px] font-medium tracking-[-0.02em] text-ink">
        Drop a product photo
      </h2>
      <p className="mt-2 max-w-[360px] text-[12.5px] leading-relaxed text-ink-muted">
        JPEG, PNG, WebP or GIF up to 20 MB. Paste with Ctrl+V, drop a folder, or
        load a suspicious sample to see the engine work.
      </p>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
        <Button variant="secondary" size="sm" onClick={onBrowse}>
          Choose files
        </Button>
        <span className="text-[11px] text-ink-faint">or drop a whole SKU folder</span>
      </div>

      <div className="mt-8 w-full max-w-[520px]">
        <p className="mb-2 text-left font-mono text-[10px] uppercase tracking-[0.08em] text-ink-faint">
          Sample fixtures
        </p>
        <div className="grid grid-cols-3 gap-2">
          {SAMPLE_IMAGES.map((sample) => (
            <button
              key={sample.id}
              type="button"
              onClick={() => onLoadSample(sample.id)}
              className="group overflow-hidden rounded-md border border-line bg-panel text-left transition-colors hover:border-line-strong hover:bg-raised"
            >
              <span className="relative block aspect-[4/3] overflow-hidden bg-white">
                <Image
                  src={sample.src}
                  alt=""
                  fill
                  sizes="160px"
                  className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </span>
              <span className="block px-2 py-2">
                <span className="block truncate text-[11px] text-ink-secondary">
                  {sample.label}
                </span>
                <span className="mt-0.5 block truncate text-[10px] text-ink-faint">
                  {sample.hint}
                </span>
              </span>
            </button>
          ))}
        </div>
      </div>

      <p className="mt-6 inline-flex items-center gap-1.5 text-[10.5px] text-ink-faint">
        <ShieldCheck size={12} className="text-success" aria-hidden="true" />
        L1 pixel and L2 metadata run on this device
      </p>
    </div>
  );
}

function StatusBar({
  entry,
  busy,
}: {
  entry: StageEntry | null;
  busy: boolean;
}) {
  const report = entry?.report;
  return (
    <div className="flex h-9 flex-wrap items-center gap-x-3 gap-y-1 border-t border-line px-4 text-[11px] text-ink-faint sm:px-5">
      <span className="max-w-[220px] truncate text-ink-muted">
        {entry?.name ?? "No file selected"}
      </span>
      {report ? (
        <>
          <span className="tnum">
            {report.dimensions.width} × {report.dimensions.height}
          </span>
          <span>{formatLabel(report.dimensions.format)}</span>
          <span className="tnum">{formatBytes(report.dimensions.fileSizeBytes)}</span>
          <span className="hash hidden sm:inline">sha256 {report.sha256.slice(0, 10)}</span>
        </>
      ) : null}
      <span className="ml-auto flex items-center gap-1.5">
        <span
          className={cn(
            "h-1.5 w-1.5 rounded-full",
            busy ? "bg-warning" : entry?.status === "error" ? "bg-error" : "bg-success",
          )}
          aria-hidden="true"
        />
        {busy ? "Analyzing" : entry?.status === "error" ? "Analysis failed" : "L1 + L2 local"}
      </span>
    </div>
  );
}

async function readAllDirectoryEntries(
  reader: FileSystemDirectoryReader,
): Promise<FileSystemEntry[]> {
  const all: FileSystemEntry[] = [];
  for (;;) {
    const batch = await new Promise<FileSystemEntry[]>((resolve, reject) => {
      reader.readEntries(resolve, reject);
    });
    if (batch.length === 0) break;
    all.push(...batch);
  }
  return all;
}

/**
 * Browsers expose dropped folders only through the non-standard entries API.
 * Walk them so "drop a whole SKU folder" actually works.
 */
export async function collectDroppedFiles(dataTransfer: DataTransfer): Promise<File[]> {
  const entries = Array.from(dataTransfer.items ?? [])
    .map((item) => item.webkitGetAsEntry?.() ?? null)
    .filter((entry): entry is FileSystemEntry => Boolean(entry));

  if (entries.length === 0) return Array.from(dataTransfer.files);

  const files: File[] = [];

  const walk = async (entry: FileSystemEntry): Promise<void> => {
    if (entry.isFile) {
      try {
        const file = await new Promise<File>((resolve, reject) => {
          (entry as FileSystemFileEntry).file(resolve, reject);
        });
        if (file.type.startsWith("image/") || /\.(jpe?g|png|webp|gif|avif)$/i.test(file.name)) {
          files.push(file);
        }
      } catch {
        // Skip files the browser cannot read and keep the rest of the folder.
      }
      return;
    }

    if (entry.isDirectory) {
      const reader = (entry as FileSystemDirectoryEntry).createReader();
      const children = await readAllDirectoryEntries(reader);
      for (const child of children) await walk(child);
    }
  };

  for (const entry of entries) await walk(entry);
  return files.length > 0 ? files : Array.from(dataTransfer.files);
}
