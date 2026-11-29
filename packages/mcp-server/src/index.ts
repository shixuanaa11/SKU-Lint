import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import {
  createReceiptFileName,
  injectDisclosureMetadata,
  lintImage,
  parseImageMetadata,
  sha256Hex,
  type DisclosureOptions,
  type PlatformId,
  type SlotType,
} from "@skulint/core";

const MAX_ANALYSIS_SIZE = 1024;

const PlatformEnum = z.enum(["amazon", "tiktok_shop", "walmart", "gmc", "etsy"]);
const SlotEnum = z.enum(["main", "secondary"]);
const DisclosureEnum = z.enum([
  "amazon_synthetic_performer",
  "gmc_composite_synthetic",
  "both",
]);

async function decodeAndLint(
  bytes: Uint8Array,
  fileName: string,
  platforms: PlatformId[],
  slot: SlotType,
  batchCount?: number,
) {
  const startedAt = performance.now();
  const metadata = parseImageMetadata(bytes);
  const sha256 = await sha256Hex(bytes);

  const image = sharp(Buffer.from(bytes), { failOn: "none" });
  const sharpMeta = await image.metadata();
  const origWidth = sharpMeta.width ?? metadata.width;
  const origHeight = sharpMeta.height ?? metadata.height;

  if (!origWidth || !origHeight) {
    throw new Error(`Could not determine image dimensions for ${fileName}`);
  }

  const scale = Math.min(1, MAX_ANALYSIS_SIZE / Math.max(origWidth, origHeight));
  const width = Math.max(1, Math.round(origWidth * scale));
  const height = Math.max(1, Math.round(origHeight * scale));

  const { data, info } = await image
    .resize(width, height, { fit: "fill" })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const result = lintImage({
    fileName,
    fileSizeBytes: bytes.byteLength,
    imageWidth: origWidth,
    imageHeight: origHeight,
    format: metadata.format,
    sha256,
    metadata,
    pixels: {
      data: new Uint8ClampedArray(data.buffer, data.byteOffset, data.byteLength),
      width: info.width,
      height: info.height,
    },
    platforms,
    slot,
    batchCount,
  });

  result.report.durationMs = Math.round(performance.now() - startedAt);
  return result.report;
}

const server = new McpServer({
  name: "skulint-mcp-server",
  version: "0.1.0",
});

server.tool(
  "lint_ecommerce_image",
  "Audit a product image against Amazon, TikTok Shop, Walmart, Google Merchant Center (GMC), and Etsy pixel & metadata compliance rules. Returns a structured ImageAuditReport JSON.",
  {
    filePath: z
      .string()
      .optional()
      .describe("Absolute or relative local path to the product image file."),
    imageBase64: z
      .string()
      .optional()
      .describe("Base64-encoded image bytes (or data URL) when not passing filePath."),
    fileName: z
      .string()
      .optional()
      .describe("Optional file name when passing imageBase64 (default: image.png)."),
    platforms: z
      .array(PlatformEnum)
      .min(1)
      .default(["amazon", "gmc"])
      .describe("Target e-commerce marketplaces to validate against."),
    slot: SlotEnum.default("main").describe("Listing image slot: main or secondary."),
    batchCount: z
      .number()
      .int()
      .positive()
      .optional()
      .describe("Total number of images in the SKU set (used for TikTok 5-image rule)."),
  },
  async ({ filePath, imageBase64, fileName, platforms, slot, batchCount }) => {
    if (!filePath && !imageBase64) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: "Either filePath or imageBase64 must be provided.",
          },
        ],
      };
    }

    let bytes: Uint8Array;
    let resolvedName = fileName ?? "image.png";

    if (filePath) {
      const absPath = path.resolve(filePath);
      const raw = await readFile(absPath);
      bytes = new Uint8Array(raw.buffer, raw.byteOffset, raw.byteLength);
      resolvedName = path.basename(absPath);
    } else {
      const cleaned = (imageBase64 ?? "").replace(/^data:[^;]+;base64,/, "");
      const buf = Buffer.from(cleaned, "base64");
      bytes = new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
    }

    const report = await decodeAndLint(bytes, resolvedName, platforms, slot, batchCount);
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(report, null, 2),
        },
      ],
    };
  },
);

server.tool(
  "inject_ai_disclosure_metadata",
  "Losslessly inject Amazon synthetic-performer XMP and/or IPTC DigitalSourceType metadata into a local JPEG or PNG image without re-encoding pixels, and generate a verifiable SHA-256 compliance receipt JSON.",
  {
    filePath: z
      .string()
      .describe("Local path to the source JPEG or PNG image."),
    disclosureType: DisclosureEnum.default("both").describe(
      "Which disclosure tags to inject: amazon_synthetic_performer, gmc_composite_synthetic, or both.",
    ),
    outputPath: z
      .string()
      .optional()
      .describe("Optional output path for the disclosed image."),
  },
  async ({ filePath, disclosureType, outputPath }) => {
    const absPath = path.resolve(filePath);
    const raw = await readFile(absPath);
    const bytes = new Uint8Array(raw.buffer, raw.byteOffset, raw.byteLength);
    const meta = parseImageMetadata(bytes);

    const options: DisclosureOptions = {};
    if (disclosureType === "amazon_synthetic_performer" || disclosureType === "both") {
      options.amazonSyntheticPerformer = true;
    }
    if (disclosureType === "gmc_composite_synthetic" || disclosureType === "both") {
      options.digitalSourceType = "compositeSynthetic";
    }

    const result = await injectDisclosureMetadata({
      bytes,
      fileName: path.basename(absPath),
      format: meta.format,
      options,
    });

    const ext = meta.format === "jpeg" ? ".jpg" : ".png";
    const stem = path.basename(absPath, path.extname(absPath));
    const finalOut = outputPath
      ? path.resolve(outputPath)
      : path.join(path.dirname(absPath), `${stem}.disclosed${ext}`);
    const receiptPath = path.join(
      path.dirname(finalOut),
      createReceiptFileName(path.basename(finalOut)),
    );

    await writeFile(finalOut, result.bytes);
    await writeFile(receiptPath, JSON.stringify(result.receipt, null, 2), "utf8");

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              outputPath: finalOut,
              receiptPath,
              receipt: result.receipt,
            },
            null,
            2,
          ),
        },
      ],
    };
  },
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((error: unknown) => {
  console.error("SKULint MCP server fatal error:", error);
  process.exit(1);
});
