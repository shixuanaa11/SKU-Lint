import {
  computeImageEmbedding,
  lintImage,
  parseImageMetadata,
  sha256Hex,
} from "@skulint/core";
import type {
  LintWorkerRequest,
  LintWorkerResponse,
} from "../lib/lint-worker-types";

interface WorkerScope {
  onmessage: ((event: MessageEvent<LintWorkerRequest>) => void) | null;
  postMessage: (message: LintWorkerResponse, transfer?: Transferable[]) => void;
}

const scope = self as unknown as WorkerScope;

scope.onmessage = async (event: MessageEvent<LintWorkerRequest>) => {
  const {
    id,
    buffer,
    fileName,
    mimeType,
    platforms,
    slot,
    batchCount,
    maxAnalysisSize,
  } = event.data;

  try {
    const bytes = new Uint8Array(buffer);
    const metadata = parseImageMetadata(bytes);
    const sha256 = await sha256Hex(bytes);

    const blob = new Blob([buffer], {
      type: mimeType || (metadata.format === "unknown" ? "image/png" : `image/${metadata.format}`),
    });
    const bitmap = await createImageBitmap(blob);

    const scale = Math.min(
      1,
      maxAnalysisSize / Math.max(bitmap.width, bitmap.height),
    );
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = new OffscreenCanvas(width, height);
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) throw new Error("OffscreenCanvas 2D context unavailable");

    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";
    context.drawImage(bitmap, 0, 0, width, height);
    const imageData = context.getImageData(0, 0, width, height);

    const result = lintImage({
      fileName,
      fileSizeBytes: buffer.byteLength,
      imageWidth: bitmap.width,
      imageHeight: bitmap.height,
      format: metadata.format,
      sha256,
      metadata,
      pixels: imageData,
      platforms,
      slot,
      batchCount,
    });

    const embedding = computeImageEmbedding(imageData);

    bitmap.close();

    const heatmapBuffer = result.heatmap.data.buffer as ArrayBuffer;
    scope.postMessage(
      {
        id,
        ok: true,
        report: result.report,
        heatmap: {
          width: result.heatmap.width,
          height: result.heatmap.height,
          buffer: heatmapBuffer,
        },
        embedding,
      },
      [heatmapBuffer],
    );
  } catch (error) {
    scope.postMessage({
      id,
      ok: false,
      error: error instanceof Error ? error.message : "Image analysis failed",
    });
  }
};
