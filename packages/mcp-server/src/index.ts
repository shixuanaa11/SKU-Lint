import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import {
  PLATFORM_ORDER,
  compareDriftLocal,
  createReceiptFileName,
  injectDisclosureMetadata,
  lintImage,
  parseImageMetadata,
  sha256Hex,
  type DisclosureOptions,
  type PixelSource,
  type PlatformId,
  type SlotType,
} from "@skulint/core";

const MAX_ANALYSIS_SIZE = 1024;
const VALID_PLATFORMS = new Set<string>(PLATFORM_ORDER);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parsePlatforms(raw: unknown): PlatformId[] {
  if (!Array.isArray(raw) || raw.length === 0) return ["amazon", "gmc"];
  const valid = raw.filter(
    (item): item is PlatformId => typeof item === "string" && VALID_PLATFORMS.has(item),
  );
  if (valid.length === 0) {
    throw new Error(`platforms must contain one or more of: ${PLATFORM_ORDER.join(", ")}`);
  }
  return valid;
}

function parseSlot(raw: unknown): SlotType {
  if (raw === undefined) return "main";
  if (raw === "main" || raw === "secondary") return raw;
  throw new Error(`Invalid slot "${String(raw)}". Expected "main" or "secondary".`);
}

function parsePoint(raw: unknown): [number, number] | undefined {
  if (raw === undefined || raw === null) return undefined;
  if (
    Array.isArray(raw) &&
    raw.length === 2 &&
    typeof raw[0] === "number" &&
    typeof raw[1] === "number" &&
    raw[0] >= 0 &&
    raw[0] <= 1 &&
    raw[1] >= 0 &&
    raw[1] <= 1
  ) {
    return [raw[0], raw[1]];
  }
  throw new Error("Sample point must be a normalized [x, y] pair between 0 and 1.");
}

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

async function decodePixelsForDrift(
  filePath: string,
  maxSize = 640,
): Promise<{ fileName: string; pixels: PixelSource }> {
  const absPath = path.resolve(filePath);
  const raw = await readFile(absPath);
  const image = sharp(raw, { failOn: "none" });
  const sharpMeta = await image.metadata();
  const origWidth = sharpMeta.width ?? 0;
  const origHeight = sharpMeta.height ?? 0;
  if (!origWidth || !origHeight) {
    throw new Error(`Could not determine image dimensions for ${path.basename(absPath)}`);
  }

  const scale = Math.min(1, maxSize / Math.max(origWidth, origHeight));
  const width = Math.max(1, Math.round(origWidth * scale));
  const height = Math.max(1, Math.round(origHeight * scale));

  const { data, info } = await image
    .resize(width, height, { fit: "fill" })
    .toColorspace("srgb")
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  return {
    fileName: path.basename(absPath),
    pixels: {
      data: new Uint8ClampedArray(data.buffer, data.byteOffset, data.byteLength),
      width: info.width,
      height: info.height,
    },
  };
}

const TOOLS = [
  {
    name: "lint_ecommerce_image",
    description:
      "Audit a product image against Amazon, TikTok Shop, Walmart, Google Merchant Center (GMC), and Etsy pixel & metadata compliance rules. Returns a structured ImageAuditReport JSON.",
    inputSchema: {
      type: "object",
      properties: {
        filePath: {
          type: "string",
          description: "Absolute or relative local path to the product image file.",
        },
        imageBase64: {
          type: "string",
          description: "Base64-encoded image bytes (or data URL) when not passing filePath.",
        },
        fileName: {
          type: "string",
          description: "Optional file name when passing imageBase64 (default: image.png).",
        },
        platforms: {
          type: "array",
          items: {
            type: "string",
            enum: ["amazon", "tiktok_shop", "walmart", "gmc", "etsy"],
          },
          default: ["amazon", "gmc"],
          description: "Target e-commerce marketplaces to validate against.",
        },
        slot: {
          type: "string",
          enum: ["main", "secondary"],
          default: "main",
          description: "Listing image slot: main or secondary.",
        },
        batchCount: {
          type: "integer",
          minimum: 1,
          description: "Total number of images in the SKU set (used for TikTok 5-image and Amazon bulk naming rules).",
        },
      },
    },
  },
  {
    name: "inject_ai_disclosure_metadata",
    description:
      "Losslessly inject Amazon synthetic-performer XMP and/or IPTC DigitalSourceType metadata into a local JPEG or PNG image without re-encoding pixels, and generate a verifiable SHA-256 compliance receipt JSON.",
    inputSchema: {
      type: "object",
      required: ["filePath"],
      properties: {
        filePath: {
          type: "string",
          description: "Local path to the source JPEG or PNG image.",
        },
        disclosureType: {
          type: "string",
          enum: ["amazon_synthetic_performer", "gmc_composite_synthetic", "both"],
          default: "both",
          description: "Which disclosure tags to inject.",
        },
        outputPath: {
          type: "string",
          description: "Optional output path for the disclosed image.",
        },
      },
    },
  },
  {
    name: "compare_ai_drift",
    description:
      "Compare an original real product photo against an AI-generated render locally (zero API key). Computes CIEDE2000 color drift (ΔE00), structural similarity, and subject fill-ratio delta.",
    inputSchema: {
      type: "object",
      required: ["originalPath", "generatedPath"],
      properties: {
        originalPath: {
          type: "string",
          description: "Local path to the original real product photograph.",
        },
        generatedPath: {
          type: "string",
          description: "Local path to the AI-generated product image.",
        },
        originalPoint: {
          type: "array",
          items: { type: "number", minimum: 0, maximum: 1 },
          minItems: 2,
          maxItems: 2,
          description: "Optional normalized [x, y] (0-1) point on the original image to sample subject color.",
        },
        generatedPoint: {
          type: "array",
          items: { type: "number", minimum: 0, maximum: 1 },
          minItems: 2,
          maxItems: 2,
          description: "Optional normalized [x, y] (0-1) point on the AI-generated image to sample subject color.",
        },
      },
    },
  },
] as const;

const server = new Server(
  {
    name: "skulint-mcp-server",
    version: "0.1.0",
  },
  {
    capabilities: {
      tools: {},
    },
  },
);

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [...TOOLS],
}));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: rawArgs } = request.params;
  const args = isRecord(rawArgs) ? rawArgs : {};

  try {
    if (name === "lint_ecommerce_image") {
      const filePath = typeof args.filePath === "string" ? args.filePath : undefined;
      const imageBase64 = typeof args.imageBase64 === "string" ? args.imageBase64 : undefined;
      if (!filePath && !imageBase64) {
        return {
          isError: true,
          content: [{ type: "text", text: "Either filePath or imageBase64 must be provided." }],
        };
      }

      const platforms = parsePlatforms(args.platforms);
      const slot = parseSlot(args.slot);
      const batchCount =
        typeof args.batchCount === "number" && Number.isInteger(args.batchCount) && args.batchCount > 0
          ? args.batchCount
          : undefined;

      let bytes: Uint8Array;
      let resolvedName = typeof args.fileName === "string" && args.fileName ? args.fileName : "image.png";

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
        content: [{ type: "text", text: JSON.stringify(report, null, 2) }],
      };
    }

    if (name === "inject_ai_disclosure_metadata") {
      const filePath = typeof args.filePath === "string" ? args.filePath : "";
      if (!filePath) {
        return {
          isError: true,
          content: [{ type: "text", text: "filePath is required." }],
        };
      }
      const disclosureType =
        args.disclosureType === "amazon_synthetic_performer" ||
        args.disclosureType === "gmc_composite_synthetic" ||
        args.disclosureType === "both"
          ? args.disclosureType
          : "both";
      const outputPath = typeof args.outputPath === "string" ? args.outputPath : undefined;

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
    }

    if (name === "compare_ai_drift") {
      const originalPath = typeof args.originalPath === "string" ? args.originalPath : "";
      const generatedPath = typeof args.generatedPath === "string" ? args.generatedPath : "";
      if (!originalPath || !generatedPath) {
        return {
          isError: true,
          content: [{ type: "text", text: "originalPath and generatedPath are required." }],
        };
      }

      const originalPoint = parsePoint(args.originalPoint);
      const generatedPoint = parsePoint(args.generatedPoint);

      const [orig, gen] = await Promise.all([
        decodePixelsForDrift(originalPath),
        decodePixelsForDrift(generatedPath),
      ]);
      const drift = compareDriftLocal(orig.pixels, gen.pixels, {
        originalPoint,
        generatedPoint,
      });

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                original: orig.fileName,
                generated: gen.fileName,
                ...drift,
              },
              null,
              2,
            ),
          },
        ],
      };
    }

    return {
      isError: true,
      content: [{ type: "text", text: `Unknown tool: ${name}` }],
    };
  } catch (error) {
    return {
      isError: true,
      content: [
        {
          type: "text",
          text: error instanceof Error ? error.message : String(error),
        },
      ],
    };
  }
});

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((error: unknown) => {
  console.error("SKULint MCP server fatal error:", error);
  process.exit(1);
});
