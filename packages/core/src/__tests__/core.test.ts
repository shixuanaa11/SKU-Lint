import { deflateSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import {
  analyzePixels,
  buildXmpPacket,
  compareDriftLocal,
  computeImageEmbedding,
  deltaE2000,
  findDuplicatePairs,
  formatBytes,
  injectDisclosureMetadata,
  lintImage,
  parseImageMetadata,
  parseVlmDriftPayload,
  parseVlmPayload,
  sha256Hex,
  vlmPayloadToIssues,
} from "../index";
import type { MetadataInfo, PixelSource } from "../types";

const WHITE = [255, 255, 255, 255] as const;

function createPixels(width: number, height: number): PixelSource & { data: Uint8ClampedArray } {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    data[i * 4] = WHITE[0];
    data[i * 4 + 1] = WHITE[1];
    data[i * 4 + 2] = WHITE[2];
    data[i * 4 + 3] = WHITE[3];
  }
  return { data, width, height };
}

function fillRect(
  pixels: PixelSource,
  x0: number,
  y0: number,
  width: number,
  height: number,
  color: [number, number, number],
) {
  const { data, width: stride } = pixels;
  for (let y = y0; y < y0 + height; y++) {
    for (let x = x0; x < x0 + width; x++) {
      const offset = (y * stride + x) * 4;
      data[offset] = color[0];
      data[offset + 1] = color[1];
      data[offset + 2] = color[2];
      data[offset + 3] = 255;
    }
  }
}

function metadata(overrides: Partial<MetadataInfo> = {}): MetadataInfo {
  return {
    format: "png",
    width: 1200,
    height: 1200,
    colorSpace: "sRGB",
    hasIccProfile: false,
    hasAlpha: false,
    frameCount: 1,
    xmpPresent: false,
    amazonSyntheticPerformer: false,
    ...overrides,
  };
}

describe("L1 pixel engine", () => {
  it("treats a pure white canvas as a clean background", () => {
    const pixels = createPixels(64, 64);
    const { metrics, heatmap } = analyzePixels(pixels);

    expect(metrics.backgroundPixelCount).toBe(64 * 64);
    expect(metrics.nonPureWhiteBgRatio).toBe(0);
    expect(metrics.edgeTouchPixels).toBe(0);
    expect(metrics.subjectBoundingBox).toBeNull();
    expect(heatmap.data.some((value, index) => index % 4 === 3 && value > 0)).toBe(false);
  });

  it("measures near-white backgrounds and subject fill", () => {
    const pixels = createPixels(100, 100);
    // RGB(254,254,254) is invisible to the eye but fails a strict white check.
    fillRect(pixels, 0, 0, 100, 100, [254, 254, 254]);
    fillRect(pixels, 30, 30, 40, 40, [30, 40, 50]);

    const { metrics, heatmap } = analyzePixels(pixels);

    expect(metrics.nonPureWhiteBgRatio).toBeCloseTo(1, 5);
    expect(metrics.subjectFillRatio).toBeCloseTo(0.4, 2);
    expect(metrics.subjectBoundingBox?.box[0]).toBeCloseTo(0.3, 2);
    // The 254 background also fails the strict 1px frame check.
    expect(metrics.edgeTouchPixels).toBe(396);

    const heatmapAlpha = heatmap.data[3];
    expect(heatmapAlpha).toBeGreaterThan(0);
    expect(heatmap.data[0]).toBe(255);
    expect(heatmap.data[1]).toBe(0);
    expect(heatmap.data[2]).toBe(127);
  });

  it("detects product pixels touching the outer frame", () => {
    const pixels = createPixels(50, 50);
    fillRect(pixels, 0, 25, 1, 1, [20, 20, 20]);
    const { metrics } = analyzePixels(pixels);

    expect(metrics.edgeTouchPixels).toBe(1);
    expect(metrics.edgeBandPixels).toBeGreaterThan(0);
  });

  it("flags a grey fringe inside a cutout", () => {
    const pixels = createPixels(80, 80);
    fillRect(pixels, 20, 20, 40, 40, [232, 232, 232]);
    fillRect(pixels, 24, 24, 32, 32, [40, 60, 50]);

    const { metrics } = analyzePixels(pixels);
    expect(metrics.haloPixelRatio).toBeGreaterThan(0.2);
  });

  it("does not eat a white product or flag a silver product as a cutout halo", () => {
    const whiteProduct = createPixels(100, 100);
    fillRect(whiteProduct, 10, 10, 80, 80, [242, 242, 244]);
    const whiteRes = analyzePixels(whiteProduct);
    expect(whiteRes.metrics.nonPureWhiteBgRatio).toBe(0);
    expect(whiteRes.metrics.subjectFillRatio).toBeCloseTo(0.8, 2);
    expect(whiteRes.metrics.haloPixelRatio).toBe(0);

    const silverProduct = createPixels(100, 100);
    fillRect(silverProduct, 10, 10, 80, 80, [220, 220, 220]);
    const silverRes = analyzePixels(silverProduct);
    expect(silverRes.metrics.haloPixelRatio).toBe(0);
  });

  it("ignores opaque RGBA headers when no pixel is actually transparent", () => {
    const pixels = createPixels(100, 100);
    fillRect(pixels, 10, 10, 80, 80, [40, 80, 140]);
    const result = lintImage({
      fileName: "opaque-rgba.png",
      fileSizeBytes: 80_000,
      imageWidth: 2000,
      imageHeight: 2000,
      format: "png",
      sha256: "3".repeat(64),
      metadata: metadata({ width: 2000, height: 2000, hasAlpha: true }),
      pixels,
      platforms: ["etsy"],
      slot: "main",
    });

    expect(result.report.issues.some((i) => i.ruleId === "fmt_file_format")).toBe(false);
  });
});

describe("rule evaluation", () => {
  it("raises the Amazon resolution floor", () => {
    const pixels = createPixels(120, 120);
    fillRect(pixels, 10, 10, 100, 100, [30, 40, 50]);
    const result = lintImage({
      fileName: "small.png",
      fileSizeBytes: 120_000,
      imageWidth: 400,
      imageHeight: 400,
      format: "png",
      sha256: "0".repeat(64),
      metadata: metadata({ width: 400, height: 400 }),
      pixels,
      platforms: ["amazon"],
      slot: "main",
    });

    const issue = result.report.issues.find((item) => item.ruleId === "fmt_resolution");
    expect(issue?.severity).toBe("error");
    expect(issue?.expectedValue).toContain("500");
    expect(result.report.overallStatus).toBe("high_risk_suppression");
  });

  it("flags off-white backgrounds across the three white-background platforms", () => {
    const pixels = createPixels(120, 120);
    fillRect(pixels, 0, 0, 120, 120, [253, 253, 253]);
    fillRect(pixels, 20, 20, 80, 80, [20, 30, 40]);

    const result = lintImage({
      fileName: "off-white.png",
      fileSizeBytes: 500_000,
      imageWidth: 1600,
      imageHeight: 1600,
      format: "png",
      sha256: "1".repeat(64),
      metadata: metadata({ width: 1600, height: 1600 }),
      pixels,
      platforms: ["amazon", "tiktok_shop", "walmart"],
      slot: "main",
    });

    const platforms = result.report.issues
      .filter((issue) => issue.ruleId === "px_pure_white")
      .map((issue) => issue.platform);
    expect(platforms).toEqual(["amazon", "tiktok_shop", "walmart"]);
    expect(result.report.platformSummaries).toHaveLength(3);
    const amazonSummary = result.report.platformSummaries.find((s) => s.platform === "amazon");
    expect(amazonSummary?.evaluatedRules).toBeGreaterThan(0);
    expect(amazonSummary?.passedRules).toBeLessThan(amazonSummary?.evaluatedRules ?? 0);
    expect(amazonSummary?.errorCount).toBeGreaterThan(0);
  });

  it("counts the SKU set for TikTok", () => {
    const pixels = createPixels(60, 60);
    fillRect(pixels, 5, 5, 50, 50, [20, 30, 40]);
    const result = lintImage({
      fileName: "one.png",
      fileSizeBytes: 90_000,
      imageWidth: 800,
      imageHeight: 800,
      format: "png",
      sha256: "2".repeat(64),
      metadata: metadata({ width: 800, height: 800 }),
      pixels,
      platforms: ["tiktok_shop"],
      slot: "main",
      batchCount: 1,
    });

    const issue = result.report.issues.find((item) => item.ruleId === "set_completeness");
    expect(issue?.severity).toBe("error");
    expect(result.report.passedRules).toBeGreaterThan(0);
  });

  it("enforces sRGB color space across Amazon, Walmart, and Etsy", () => {
    const pixels = createPixels(80, 80);
    fillRect(pixels, 10, 10, 60, 60, [20, 30, 40]);
    const result = lintImage({
      fileName: "cmyk-shot.jpg",
      fileSizeBytes: 200_000,
      imageWidth: 2000,
      imageHeight: 2000,
      format: "jpeg",
      sha256: "4".repeat(64),
      metadata: metadata({ width: 2000, height: 2000, colorSpace: "CMYK" }),
      pixels,
      platforms: ["amazon", "walmart", "etsy"],
      slot: "main",
    });

    const colorIssues = result.report.issues
      .filter((i) => i.ruleId === "fmt_colorspace")
      .map((i) => i.platform);
    expect(colorIssues).toEqual(["amazon", "walmart", "etsy"]);
  });

  it("checks Amazon ASIN.MAIN.jpg naming only in batch mode", () => {
    const pixels = createPixels(80, 80);
    fillRect(pixels, 6, 6, 68, 68, [20, 30, 40]);

    const single = lintImage({
      fileName: "my-product.jpg",
      fileSizeBytes: 200_000,
      imageWidth: 1600,
      imageHeight: 1600,
      format: "jpeg",
      sha256: "5".repeat(64),
      metadata: metadata({ width: 1600, height: 1600 }),
      pixels,
      platforms: ["amazon"],
      slot: "main",
      batchCount: 1,
    });
    expect(single.report.issues.some((i) => i.ruleId === "fmt_filename")).toBe(false);

    const badBatch = lintImage({
      fileName: "my-product.jpg",
      fileSizeBytes: 200_000,
      imageWidth: 1600,
      imageHeight: 1600,
      format: "jpeg",
      sha256: "5".repeat(64),
      metadata: metadata({ width: 1600, height: 1600 }),
      pixels,
      platforms: ["amazon"],
      slot: "main",
      batchCount: 3,
    });
    expect(badBatch.report.issues.some((i) => i.ruleId === "fmt_filename")).toBe(true);

    const goodBatch = lintImage({
      fileName: "B08N5WRWNW.MAIN.jpg",
      fileSizeBytes: 200_000,
      imageWidth: 1600,
      imageHeight: 1600,
      format: "jpeg",
      sha256: "5".repeat(64),
      metadata: metadata({ width: 1600, height: 1600 }),
      pixels,
      platforms: ["amazon"],
      slot: "main",
      batchCount: 3,
    });
    expect(goodBatch.report.issues.some((i) => i.ruleId === "fmt_filename")).toBe(false);
  });

  it("reminds Etsy sellers to keep an unedited real photo when AI metadata is present", () => {
    const pixels = createPixels(80, 80);
    fillRect(pixels, 10, 10, 60, 60, [20, 30, 40]);

    const realPhoto = lintImage({
      fileName: "real.jpg",
      fileSizeBytes: 200_000,
      imageWidth: 2000,
      imageHeight: 2000,
      format: "jpeg",
      sha256: "6".repeat(64),
      metadata: metadata({ width: 2000, height: 2000 }),
      pixels,
      platforms: ["etsy"],
      slot: "main",
    });
    expect(realPhoto.report.issues.some((i) => i.ruleId === "set_unedited_photo")).toBe(false);

    const aiPhoto = lintImage({
      fileName: "ai-edited.jpg",
      fileSizeBytes: 200_000,
      imageWidth: 2000,
      imageHeight: 2000,
      format: "jpeg",
      sha256: "6".repeat(64),
      metadata: metadata({ width: 2000, height: 2000, amazonSyntheticPerformer: true }),
      pixels,
      platforms: ["etsy"],
      slot: "main",
    });
    const reminder = aiPhoto.report.issues.find((i) => i.ruleId === "set_unedited_photo");
    expect(reminder).toBeDefined();
    expect(reminder?.requiresHumanCheck).toBe(true);
  });
});

describe("CIEDE2000", () => {
  it("returns zero for identical colours", () => {
    expect(deltaE2000([120, 80, 40], [120, 80, 40])).toBeCloseTo(0, 5);
  });

  it("separates black from white by a wide margin", () => {
    expect(deltaE2000([0, 0, 0], [255, 255, 255])).toBeGreaterThan(90);
  });

  it("treats a two-level colour drift as imperceptible", () => {
    expect(deltaE2000([255, 0, 0], [254, 2, 1])).toBeLessThan(2);
  });
});

describe("XMP injection", () => {
  const fakeJpeg = new Uint8Array([
    0xff, 0xd8,
    0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00,
    0xff, 0xda, 0x00, 0x08, 0x01, 0x01, 0x00, 0x00, 0x3f, 0x00,
    0x12, 0x34, 0x56,
    0xff, 0xd9,
  ]);

  it("writes Amazon and GMC disclosures into a JPEG", async () => {
    const result = await injectDisclosureMetadata({
      bytes: fakeJpeg,
      fileName: "bottle.jpg",
      format: "jpeg",
      options: {
        amazonSyntheticPerformer: true,
        digitalSourceType: "compositeSynthetic",
      },
    });

    expect(result.bytes[0]).toBe(0xff);
    expect(result.bytes[1]).toBe(0xd8);
    const text = new TextDecoder().decode(result.bytes);
    expect(text).toContain("contains-synthetic-performer");
    expect(text).toContain("compositeSynthetic");

    const parsed = parseImageMetadata(result.bytes);
    expect(parsed.xmpPresent).toBe(true);
    expect(parsed.amazonSyntheticPerformer).toBe(true);
    expect(parsed.iptcDigitalSourceType).toContain("compositeSynthetic");

    expect(result.receipt.file.sha256).toHaveLength(64);
    expect(result.receipt.disclosures.containsSyntheticPerformer).toBe(true);
  });

  it("preserves existing XMP keywords when merging", () => {
    const existing = `<?xpacket begin="\uFEFF"?><x:xmpmeta xmlns:x="adobe:ns:meta/">
<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
<rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/">
<dc:subject><rdf:Bag><rdf:li>summer-collection</rdf:li></rdf:Bag></dc:subject>
</rdf:Description></rdf:RDF></x:xmpmeta>`;

    const merged = buildXmpPacket(
      { amazonSyntheticPerformer: true, digitalSourceType: "trainedAlgorithmicMedia" },
      existing,
    );

    expect(merged).toContain("summer-collection");
    expect(merged).toContain("contains-synthetic-performer");
    expect(merged).toContain("trainedAlgorithmicMedia");
  });

  it("injects into a PNG without breaking chunk CRCs", async () => {
    const png = buildPng(2, 2);
    const result = await injectDisclosureMetadata({
      bytes: png,
      fileName: "swatch.png",
      format: "png",
      options: { amazonSyntheticPerformer: true },
    });

    const parsed = parseImageMetadata(result.bytes);
    expect(parsed.xmpPresent).toBe(true);
    expect(parsed.amazonSyntheticPerformer).toBe(true);
    expect(parsed.width).toBe(2);
    expect(parsed.height).toBe(2);

    // Re-injection must replace the packet instead of stacking duplicates.
    const again = await injectDisclosureMetadata({
      bytes: result.bytes,
      fileName: "swatch.png",
      format: "png",
      options: { amazonSyntheticPerformer: true },
    });
    const packetCount = new TextDecoder()
      .decode(again.bytes)
      .split("XML:com.adobe.xmp").length - 1;
    expect(packetCount).toBe(1);
  });
});

describe("helpers", () => {
  it("formats file sizes and hashes deterministically", async () => {
    expect(formatBytes(5242880)).toBe("5.00 MB");
    const hash = await sha256Hex(new TextEncoder().encode("skulint"));
    expect(hash).toHaveLength(64);
    expect(hash).toMatch(/^[0-9a-f]+$/);
  });
});

describe("AI drift & batch duplicate detection", () => {
  it("computes local color drift and structural similarity", () => {
    const original = createPixels(80, 80);
    fillRect(original, 20, 20, 40, 40, [40, 120, 200]);

    const shifted = createPixels(80, 80);
    fillRect(shifted, 20, 20, 40, 40, [200, 70, 50]);

    const drift = compareDriftLocal(original, shifted);
    expect(drift.deltaE).toBeGreaterThan(10);
    expect(drift.colorSeverity).toBe("error");
    expect(drift.structuralSimilarity).toBeGreaterThan(0.5);
  });

  it("flags near-duplicate images in a batch", () => {
    const a = createPixels(64, 64);
    fillRect(a, 12, 12, 40, 40, [30, 80, 120]);
    const b = createPixels(64, 64);
    fillRect(b, 12, 12, 40, 40, [32, 82, 118]);
    const c = createPixels(64, 64);
    fillRect(c, 4, 4, 56, 56, [220, 40, 40]);

    const pairs = findDuplicatePairs([
      { fileName: "front.jpg", embedding: computeImageEmbedding(a) },
      { fileName: "front-copy.jpg", embedding: computeImageEmbedding(b) },
      { fileName: "back.jpg", embedding: computeImageEmbedding(c) },
    ]);

    expect(pairs.length).toBeGreaterThanOrEqual(1);
    expect(pairs[0]?.aName).toBe("front.jpg");
    expect(pairs[0]?.bName).toBe("front-copy.jpg");
    expect(pairs[0]?.similarity).toBeGreaterThan(0.95);
    expect(pairs.some((p) => p.aName === "back.jpg" || p.bName === "back.jpg")).toBe(false);
  });

  it("avoids false color drift when the same product moves onto a lifestyle backdrop", () => {
    const studio = createPixels(100, 100);
    fillRect(studio, 25, 25, 50, 50, [200, 35, 40]);

    const lifestyle = createPixels(100, 100);
    fillRect(lifestyle, 0, 0, 100, 100, [185, 145, 105]);
    fillRect(lifestyle, 25, 25, 50, 50, [200, 35, 40]);

    const drift = compareDriftLocal(studio, lifestyle);
    expect(drift.deltaE).toBeLessThan(2);
    expect(drift.colorSeverity).toBe("pass");
  });
});

describe("L3 BYOK VLM parser & issue mapping", () => {
  it("parses fenced JSON and maps promotional text + unincluded props", () => {
    const raw = "```json\n" + JSON.stringify({
      has_promotional_text: true,
      detected_texts: ["50% OFF", "FREE SHIPPING"],
      has_watermark_or_badge: false,
      has_photorealistic_person_or_hand: true,
      has_mannequin_or_hanger: false,
      is_collage: false,
      suspected_unincluded_props: [
        { item: "ceramic vase", confidence: 0.84 },
      ],
    }) + "\n```";

    const payload = parseVlmPayload(raw);
    expect(payload.has_promotional_text).toBe(true);
    expect(payload.detected_texts).toEqual(["50% OFF", "FREE SHIPPING"]);

    const issues = vlmPayloadToIssues(payload, ["amazon", "tiktok_shop"], "main", false);
    expect(issues.some((i) => i.ruleId === "vlm_promotional_text")).toBe(true);
    expect(issues.some((i) => i.ruleId === "vlm_synthetic_person_xmp")).toBe(true);
    const prop = issues.find((i) => i.requiresHumanCheck === true);
    expect(prop?.title).toContain("ceramic vase");
  });

  it("parses drift diff payload", () => {
    const diff = parseVlmDriftPayload(
      JSON.stringify({
        packaging_text_errors: [
          { original: "250ml", generated: "250mI", severity: "error" },
        ],
        logo_distortion_detected: true,
        logo_notes: "Slight warp on top serif",
        hallucinated_or_missing_parts: ["Extra silver cap"],
      }),
    );
    expect(diff.packaging_text_errors).toHaveLength(1);
    expect(diff.logo_distortion_detected).toBe(true);
    expect(diff.hallucinated_or_missing_parts).toEqual(["Extra silver cap"]);
  });
});

/* -------------------------------------------------------------------------- */
/* Minimal PNG builder used by the injection test                             */
/* -------------------------------------------------------------------------- */

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let k = 0; k < 8; k++) {
      crc = crc & 1 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1;
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Uint8Array): Uint8Array {
  const output = new Uint8Array(12 + data.length);
  const view = new DataView(output.buffer);
  view.setUint32(0, data.length, false);
  for (let i = 0; i < 4; i++) output[4 + i] = type.charCodeAt(i);
  output.set(data, 8);
  const body = output.subarray(4, 8 + data.length);
  view.setUint32(8 + data.length, crc32(body), false);
  return output;
}

function buildPng(width: number, height: number): Uint8Array {
  const signature = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = new Uint8Array(13);
  const view = new DataView(ihdr.buffer);
  view.setUint32(0, width, false);
  view.setUint32(4, height, false);
  ihdr[8] = 8;
  ihdr[9] = 2;

  const raw = new Uint8Array(height * (1 + width * 3));
  for (let y = 0; y < height; y++) {
    raw[y * (1 + width * 3)] = 0;
  }

  const idat = new Uint8Array(deflateSync(raw));
  const parts = [
    signature,
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", new Uint8Array(0)),
  ];
  const total = parts.reduce((sum, part) => sum + part.length, 0);
  const png = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    png.set(part, offset);
    offset += part.length;
  }
  return png;
}
