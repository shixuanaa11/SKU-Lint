import { readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import {
  computeImageEmbedding,
  lintImage,
  parseImageMetadata,
  sha256Hex,
  type ImageAuditReport,
  type PixelSource,
  type PlatformId,
  type SlotType,
} from "@skulint/core";

export interface DecodedNodeLintResult {
  filePath: string;
  report: ImageAuditReport;
  embedding: number[];
}

const MAX_ANALYSIS_SIZE = 1024;

export async function lintImageBuffer(options: {
  bytes: Uint8Array;
  fileName: string;
  platforms: PlatformId[];
  slot: SlotType;
  batchCount?: number;
}): Promise<{ report: ImageAuditReport; embedding: number[] }> {
  const { bytes, fileName, platforms, slot, batchCount } = options;
  const startedAt = performance.now();

  const metadata = parseImageMetadata(bytes);
  const sha256 = await sha256Hex(bytes);

  const image = sharp(Buffer.from(bytes), { failOn: "none" });
  const sharpMeta = await image.metadata();
  const origWidth = sharpMeta.width ?? metadata.width;
  const origHeight = sharpMeta.height ?? metadata.height;

  if (!origWidth || !origHeight) {
    throw new Error(`Could not determine dimensions for ${fileName}`);
  }

  const scale = Math.min(1, MAX_ANALYSIS_SIZE / Math.max(origWidth, origHeight));
  const targetWidth = Math.max(1, Math.round(origWidth * scale));
  const targetHeight = Math.max(1, Math.round(origHeight * scale));

  const { data, info } = await image
    .resize(targetWidth, targetHeight, { fit: "fill" })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const pixels = {
    data: new Uint8ClampedArray(data.buffer, data.byteOffset, data.byteLength),
    width: info.width,
    height: info.height,
  };

  const result = lintImage({
    fileName,
    fileSizeBytes: bytes.byteLength,
    imageWidth: origWidth,
    imageHeight: origHeight,
    format: metadata.format,
    sha256,
    metadata,
    pixels,
    platforms,
    slot,
    batchCount,
  });

  result.report.durationMs = Math.round(performance.now() - startedAt);
  const embedding = computeImageEmbedding(pixels);

  return { report: result.report, embedding };
}

export async function lintImageFile(options: {
  filePath: string;
  platforms: PlatformId[];
  slot: SlotType;
  batchCount?: number;
}): Promise<DecodedNodeLintResult> {
  const raw = await readFile(options.filePath);
  const bytes = new Uint8Array(raw.buffer, raw.byteOffset, raw.byteLength);
  const fileName = path.basename(options.filePath);
  const { report, embedding } = await lintImageBuffer({
    bytes,
    fileName,
    platforms: options.platforms,
    slot: options.slot,
    batchCount: options.batchCount,
  });
  return { filePath: options.filePath, report, embedding };
}

export async function decodeImagePixels(
  filePath: string,
  maxSize = 640,
): Promise<{ fileName: string; pixels: PixelSource }> {
  const resolved = path.resolve(filePath);
  const raw = await readFile(resolved);
  const image = sharp(raw, { failOn: "none" });
  const meta = await image.metadata();
  const origWidth = meta.width ?? 0;
  const origHeight = meta.height ?? 0;

  if (!origWidth || !origHeight) {
    throw new Error(`Could not determine dimensions for ${path.basename(resolved)}`);
  }

  const scale = Math.min(1, maxSize / Math.max(origWidth, origHeight));
  const targetWidth = Math.max(1, Math.round(origWidth * scale));
  const targetHeight = Math.max(1, Math.round(origHeight * scale));

  const { data, info } = await image
    .resize(targetWidth, targetHeight, { fit: "fill" })
    .toColorspace("srgb")
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  return {
    fileName: path.basename(resolved),
    pixels: {
      data: new Uint8ClampedArray(data.buffer, data.byteOffset, data.byteLength),
      width: info.width,
      height: info.height,
    },
  };
}
