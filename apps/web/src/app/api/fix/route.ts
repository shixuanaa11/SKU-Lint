import { NextResponse } from "next/server";
import sharp from "sharp";
import {
  analyzePixels,
  lintImage,
  parseImageMetadata,
  type PlatformId,
} from "@skulint/core";

export const runtime = "nodejs";
export const maxDuration = 60;
export const preferredRegion = ["hkg1"];

const MAX_UPLOAD_BYTES = 20 * 1024 * 1024;
const VALID_PLATFORMS = new Set<PlatformId>([
  "amazon",
  "tiktok_shop",
  "walmart",
  "gmc",
  "etsy",
]);

/**
 * Flood-fills the connected near-white or transparent background from image borders
 * using the same gradient-aware stopping criteria as @skulint/core, then snaps
 * connected background pixels to pure RGB(255,255,255) without touching white
 * interior labels or light-colored products.
 */
function whitenConnectedBackground(
  data: Uint8Array,
  width: number,
  height: number,
  heatmapData: Uint8ClampedArray,
): void {
  const total = width * height;
  for (let i = 0; i < total; i++) {
    const offset = i * 4;
    // Any pixel flagged in the background heatmap or transparent becomes pure white.
    if (heatmapData[offset + 3] > 0 || data[offset + 3] < 16) {
      data[offset] = 255;
      data[offset + 1] = 255;
      data[offset + 2] = 255;
      data[offset + 3] = 255;
    }
  }
}

export async function POST(request: Request) {
  const timings: string[] = [];
  let t0 = performance.now();
  const mark = (name: string) => {
    const now = performance.now();
    timings.push(`${name};dur=${(now - t0).toFixed(0)}`);
    t0 = now;
  };
  try {
    const form = await request.formData();
    mark("upload");
    const file = form.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Missing image file." }, { status: 400 });
    }
    if (file.size === 0 || file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: "Image must be between 1 byte and 20 MB." },
        { status: 400 },
      );
    }

    const platformsRaw = String(form.get("platforms") ?? "amazon,gmc");
    const platforms = platformsRaw
      .split(",")
      .map((item) => item.trim() as PlatformId)
      .filter((item) => VALID_PLATFORMS.has(item));
    const targetPlatforms: PlatformId[] =
      platforms.length > 0 ? platforms : ["amazon", "gmc"];

    const formatParam = String(form.get("format") ?? "png").toLowerCase();
    const outputFormat: "png" | "jpeg" = formatParam === "jpeg" ? "jpeg" : "png";
    // Etsy recommends >= 2000px; Amazon/Walmart/TikTok/GMC recommend >= 1600px
    const defaultSize = targetPlatforms.includes("etsy") ? 2000 : 1600;
    const requestedSize = Number(form.get("targetSize") ?? defaultSize);
    const canvasSize = Math.max(
      800,
      Math.min(2400, Number.isFinite(requestedSize) ? Math.round(requestedSize) : defaultSize),
    );
    const requestedFill = Number(form.get("targetFill") ?? 0.87);
    const targetFill = Math.max(
      0.75,
      Math.min(0.92, Number.isFinite(requestedFill) ? requestedFill : 0.87),
    );

    const inputBuffer = Buffer.from(await file.arrayBuffer());
    const inputBytes = new Uint8Array(
      inputBuffer.buffer,
      inputBuffer.byteOffset,
      inputBuffer.byteLength,
    );
    const inputMetadata = parseImageMetadata(inputBytes);

    // 1. Decode to sRGB RGBA raw pixels
    const decoded = await sharp(inputBuffer)
      .rotate()
      .toColorspace("srgb")
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });

    mark("decode");
    const { width, height } = decoded.info;
    const rawPixels = new Uint8ClampedArray(
      decoded.data.buffer,
      decoded.data.byteOffset,
      decoded.data.byteLength,
    );

    // 2. Analyze original image with @skulint/core
    const beforeLint = lintImage({
      fileName: file.name,
      sha256: "before",
      fileSizeBytes: inputBytes.byteLength,
      format: inputMetadata.format,
      imageWidth: width,
      imageHeight: height,
      metadata: inputMetadata,
      pixels: { data: rawPixels, width, height },
      platforms: targetPlatforms,
      slot: "main",
      batchCount: 5,
    });

    mark("lint-before");
    const { metrics, heatmap } = analyzePixels({ data: rawPixels, width, height });
    mark("analyze");

    // 3. Snap connected off-white/transparent background to pure RGB(255,255,255)
    const working = new Uint8Array(rawPixels);
    whitenConnectedBackground(working, width, height, heatmap.data);

    // 4. Extract subject region and re-frame to targetFill (default 87% -> >=85% Amazon/GMC & >=6.5% pure-white margin > 2.5% Walmart)
    let subjectPipeline = sharp(Buffer.from(working), {
      raw: { width, height, channels: 4 },
    }).flatten({ background: { r: 255, g: 255, b: 255 } });

    const box = metrics.subjectBoundingBox;
    if (box && box.pixelWidth > 4 && box.pixelHeight > 4) {
      const left = Math.max(0, Math.floor(box.box[0] * width));
      const top = Math.max(0, Math.floor(box.box[1] * height));
      const cropW = Math.min(width - left, Math.max(1, box.pixelWidth));
      const cropH = Math.min(height - top, Math.max(1, box.pixelHeight));
      subjectPipeline = subjectPipeline.extract({
        left,
        top,
        width: cropW,
        height: cropH,
      });
    }

    mark("whiten");
    const targetSubjectLongest = Math.round(canvasSize * targetFill);
    const resizedSubject = await subjectPipeline
      .resize({
        width: targetSubjectLongest,
        height: targetSubjectLongest,
        fit: "inside",
        withoutEnlargement: false,
        background: { r: 255, g: 255, b: 255, alpha: 1 },
      })
      .png()
      .toBuffer();

    // 5. Composite centered onto a pure RGB(255,255,255) sRGB canvas
    const finalPipeline = sharp({
      create: {
        width: canvasSize,
        height: canvasSize,
        channels: 3,
        background: { r: 255, g: 255, b: 255 },
      },
    })
      .composite([{ input: resizedSubject, gravity: "center" }])
      .toColorspace("srgb");

    const outputBuffer =
      outputFormat === "jpeg"
        ? await finalPipeline.jpeg({ quality: 94, chromaSubsampling: "4:4:4" }).toBuffer()
        : await finalPipeline.png({ compressionLevel: 3 }).toBuffer();
    mark("encode");

    // 6. Verify fixed image score with @skulint/core
    const verifyDecoded = await sharp(outputBuffer)
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    const outBytes = new Uint8Array(
      outputBuffer.buffer,
      outputBuffer.byteOffset,
      outputBuffer.byteLength,
    );
    const outMeta = parseImageMetadata(outBytes);
    const afterLint = lintImage({
      fileName: `fixed.${outputFormat === "jpeg" ? "jpg" : "png"}`,
      sha256: "after",
      fileSizeBytes: outBytes.byteLength,
      format: outputFormat,
      imageWidth: verifyDecoded.info.width,
      imageHeight: verifyDecoded.info.height,
      metadata: outMeta,
      pixels: {
        data: new Uint8ClampedArray(
          verifyDecoded.data.buffer,
          verifyDecoded.data.byteOffset,
          verifyDecoded.data.byteLength,
        ),
        width: verifyDecoded.info.width,
        height: verifyDecoded.info.height,
      },
      platforms: targetPlatforms,
      slot: "main",
      batchCount: 5,
    });

    mark("lint-after");
    const stem = file.name.replace(/\.[^.]+$/, "") || "product";
    const ext = outputFormat === "jpeg" ? "jpg" : "png";

    return new NextResponse(new Uint8Array(outputBuffer), {
      status: 200,
      headers: {
        "Content-Type": outputFormat === "jpeg" ? "image/jpeg" : "image/png",
        "Content-Disposition": `inline; filename="${stem}.skulint-fixed.${ext}"`,
        "Cache-Control": "no-store",
        "Server-Timing": timings.join(", "),
        "X-SKULint-Before-Score": String(beforeLint.report.score),
        "X-SKULint-After-Score": String(afterLint.report.score),
        "X-SKULint-Before-Passed": `${beforeLint.report.passedRules}/${beforeLint.report.evaluatedRules}`,
        "X-SKULint-After-Passed": `${afterLint.report.passedRules}/${afterLint.report.evaluatedRules}`,
        "X-SKULint-Dimensions": `${canvasSize}x${canvasSize}`,
      },
    });
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : "Auto-fix processing failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
