import type {
  ComplianceReceipt,
  DisclosureOptions,
  ImageAuditReport,
  ImageFormat,
} from "../types";
import { ascii, be16, be32, detectFormat, toBytes } from "./image-bytes";
import { parseImageMetadata } from "./parse";

const TOOL_NAME = "SKULint";
const TOOL_VERSION = "0.1.0";
const XMP_NAMESPACE = "http://ns.adobe.com/xap/1.0/\0";
const DIGITAL_SOURCE_PREFIX = "http://cv.iptc.org/newscodes/digitalsourcetype/";

const XMP_OPEN = `<?xpacket begin="\uFEFF" id="W5M0MpCehiHzreSzNTczkc9d"?>
<x:xmpmeta xmlns:x="adobe:ns:meta/" x:xmptk="${TOOL_NAME} ${TOOL_VERSION}">
 <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
  <rdf:Description rdf:about=""
    xmlns:dc="http://purl.org/dc/elements/1.1/"
    xmlns:Iptc4xmpExt="http://iptc.org/std/Iptc4xmpExt/2008-02-29/"
    xmlns:xmp="http://ns.adobe.com/xap/1.0/">
`;
const XMP_CLOSE = `  </rdf:Description>
 </rdf:RDF>
</x:xmpmeta>
<?xpacket end="w"?>`;

function disclosureProperties(options: DisclosureOptions, existing?: string): string[] {
  const properties: string[] = [];

  if (options.amazonSyntheticPerformer && !existing?.includes("contains-synthetic-performer")) {
    properties.push(
      "   <dc:subject><rdf:Bag><rdf:li>contains-synthetic-performer</rdf:li></rdf:Bag></dc:subject>",
    );
  }

  if (options.digitalSourceType && !/DigitalSourceType/i.test(existing ?? "")) {
    properties.push(
      `   <Iptc4xmpExt:DigitalSourceType>${DIGITAL_SOURCE_PREFIX}${options.digitalSourceType}</Iptc4xmpExt:DigitalSourceType>`,
    );
  }

  return properties;
}

export function buildXmpPacket(options: DisclosureOptions, existing?: string): string {
  const properties = disclosureProperties(options, existing);

  if (!properties.length) {
    return existing ?? `${XMP_OPEN}${XMP_CLOSE}`;
  }

  if (existing && existing.includes("</rdf:RDF>")) {
    const extra = `  <rdf:Description rdf:about=""
    xmlns:dc="http://purl.org/dc/elements/1.1/"
    xmlns:Iptc4xmpExt="http://iptc.org/std/Iptc4xmpExt/2008-02-29/"
    xmlns:xmp="http://ns.adobe.com/xap/1.0/">
${properties.join("\n")}
  </rdf:Description>
`;
    return existing.replace("</rdf:RDF>", `${extra}</rdf:RDF>`);
  }

  const metadataDate = new Date().toISOString();
  return `${XMP_OPEN}${properties.join("\n")}
   <xmp:CreatorTool>${TOOL_NAME} ${TOOL_VERSION}</xmp:CreatorTool>
   <xmp:MetadataDate>${metadataDate}</xmp:MetadataDate>
${XMP_CLOSE}`;
}

/* -------------------------------------------------------------------------- */
/* JPEG                                                                       */
/* -------------------------------------------------------------------------- */

interface JpegSegment {
  marker: number;
  start: number;
  end: number;
}

function isXmpApp1(bytes: Uint8Array, segment: JpegSegment): boolean {
  if (segment.marker !== 0xe1) return false;
  if (segment.end - segment.start < 4 + 29) return false;
  return ascii(bytes, segment.start + 4, 29) === XMP_NAMESPACE;
}

function isExifApp1(bytes: Uint8Array, segment: JpegSegment): boolean {
  if (segment.marker !== 0xe1) return false;
  if (segment.end - segment.start < 4 + 6) return false;
  return ascii(bytes, segment.start + 4, 6) === "Exif\0\0";
}

function injectXmpIntoJpeg(bytes: Uint8Array, packet: string): Uint8Array {
  const packetBytes = new TextEncoder().encode(packet);
  const segmentLength = 2 + 29 + packetBytes.length;
  if (segmentLength > 65535) {
    throw new Error("XMP packet is too large for a single JPEG APP1 segment");
  }

  const xmpSegment = new Uint8Array(4 + 29 + packetBytes.length);
  xmpSegment[0] = 0xff;
  xmpSegment[1] = 0xe1;
  xmpSegment[2] = (segmentLength >> 8) & 0xff;
  xmpSegment[3] = segmentLength & 0xff;
  for (let i = 0; i < 29; i++) {
    xmpSegment[4 + i] = XMP_NAMESPACE.charCodeAt(i);
  }
  xmpSegment.set(packetBytes, 4 + 29);

  const segments: JpegSegment[] = [];
  let offset = 2;
  let sosStart = bytes.length;

  while (offset + 2 <= bytes.length) {
    if (bytes[offset] !== 0xff) {
      offset++;
      continue;
    }
    const marker = bytes[offset + 1] ?? 0;
    if (marker === 0xff) {
      offset++;
      continue;
    }
    const start = offset;
    offset += 2;

    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      segments.push({ marker, start, end: offset });
      continue;
    }
    if (marker === 0xd9) {
      segments.push({ marker, start, end: offset });
      break;
    }
    if (offset + 2 > bytes.length) break;

    const length = be16(bytes, offset);
    const end = offset + length;
    if (length < 2 || end > bytes.length) break;

    if (marker === 0xda) {
      sosStart = start;
      break;
    }

    segments.push({ marker, start, end });
    offset = end;
  }

  const kept = segments.filter((segment) => !isXmpApp1(bytes, segment));

  let insertionIndex = 0;
  while (insertionIndex < kept.length) {
    const segment = kept[insertionIndex];
    if (segment.marker === 0xe0) {
      insertionIndex++;
      continue;
    }
    if (isExifApp1(bytes, segment)) {
      insertionIndex++;
      continue;
    }
    break;
  }

  const parts: Uint8Array[] = [bytes.subarray(0, 2)];
  for (let i = 0; i < insertionIndex; i++) {
    parts.push(bytes.subarray(kept[i].start, kept[i].end));
  }
  parts.push(xmpSegment);
  for (let i = insertionIndex; i < kept.length; i++) {
    parts.push(bytes.subarray(kept[i].start, kept[i].end));
  }
  parts.push(bytes.subarray(sosStart));

  return concat(parts);
}

/* -------------------------------------------------------------------------- */
/* PNG                                                                        */
/* -------------------------------------------------------------------------- */

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function encodePngChunk(type: string, data: Uint8Array): Uint8Array {
  const chunk = new Uint8Array(12 + data.length);
  const view = new DataView(chunk.buffer);
  view.setUint32(0, data.length, false);
  for (let i = 0; i < 4; i++) chunk[4 + i] = type.charCodeAt(i);
  chunk.set(data, 8);
  const crc = crc32(chunk.subarray(4, 8 + data.length));
  view.setUint32(8 + data.length, crc, false);
  return chunk;
}

function isXmpItxt(data: Uint8Array): boolean {
  const zero = data.indexOf(0);
  if (zero <= 0) return false;
  return ascii(data, 0, zero) === "XML:com.adobe.xmp";
}

function injectXmpIntoPng(bytes: Uint8Array, packet: string): Uint8Array {
  const chunks: Array<{ type: string; data: Uint8Array }> = [];
  let offset = 8;
  while (offset + 12 <= bytes.length) {
    const length = be32(bytes, offset);
    const type = ascii(bytes, offset + 4, 4);
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;
    if (dataEnd + 4 > bytes.length) break;
    chunks.push({ type, data: bytes.subarray(dataStart, dataEnd) });
    offset = dataEnd + 4;
    if (type === "IEND") break;
  }

  if (chunks.length === 0 || chunks[0].type !== "IHDR") {
    throw new Error("Invalid PNG: missing IHDR");
  }

  const keyword = new TextEncoder().encode("XML:com.adobe.xmp");
  const packetBytes = new TextEncoder().encode(packet);
  const itxt = new Uint8Array(keyword.length + 5 + packetBytes.length);
  itxt.set(keyword, 0);
  // null terminator, compression flag 0, method 0, empty language + translated keyword
  itxt[keyword.length] = 0;
  itxt[keyword.length + 1] = 0;
  itxt[keyword.length + 2] = 0;
  itxt[keyword.length + 3] = 0;
  itxt[keyword.length + 4] = 0;
  itxt.set(packetBytes, keyword.length + 5);

  const xmpChunk = encodePngChunk("iTXt", itxt);
  const signature = bytes.subarray(0, 8);
  const parts: Uint8Array[] = [signature];

  chunks.forEach((chunk, index) => {
    if (chunk.type === "iTXt" && isXmpItxt(chunk.data)) return;
    parts.push(encodePngChunk(chunk.type, chunk.data));
    if (index === 0) parts.push(xmpChunk);
  });

  return concat(parts);
}

function concat(parts: Uint8Array[]): Uint8Array {
  const total = parts.reduce((sum, part) => sum + part.length, 0);
  const result = new Uint8Array(total);
  let cursor = 0;
  for (const part of parts) {
    result.set(part, cursor);
    cursor += part.length;
  }
  return result;
}

/* -------------------------------------------------------------------------- */
/* Hashing and receipt                                                        */
/* -------------------------------------------------------------------------- */

export async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new Error("SHA-256 requires Web Crypto (serve the app over HTTPS or localhost)");
  }
  const digest = await subtle.digest("SHA-256", bytes as unknown as BufferSource);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export interface InjectDisclosureInput {
  bytes: Uint8Array;
  fileName: string;
  format: ImageFormat;
  options: DisclosureOptions;
  auditSnapshot?: ComplianceReceipt["auditSnapshot"];
}

export interface InjectDisclosureResult {
  bytes: Uint8Array;
  receipt: ComplianceReceipt;
}

export async function injectDisclosureMetadata(
  input: InjectDisclosureInput,
): Promise<InjectDisclosureResult> {
  const bytes = toBytes(input.bytes);
  const format = input.format === "unknown" ? detectFormat(bytes) : input.format;

  if (!input.options.amazonSyntheticPerformer && !input.options.digitalSourceType) {
    throw new Error("Select at least one disclosure to write");
  }
  if (format !== "jpeg" && format !== "png") {
    throw new Error("V0.1 can write disclosures into JPEG and PNG files only");
  }

  const parsed = parseImageMetadata(bytes);
  const packet = buildXmpPacket(input.options, parsed.xmpPacket);
  const output =
    format === "jpeg"
      ? injectXmpIntoJpeg(bytes, packet)
      : injectXmpIntoPng(bytes, packet);

  const sha256 = await sha256Hex(bytes);
  const digitalSourceType = input.options.digitalSourceType
    ? `${DIGITAL_SOURCE_PREFIX}${input.options.digitalSourceType}`
    : undefined;

  const receipt: ComplianceReceipt = {
    schema: "skulint.compliance-receipt/1.0",
    generatedAt: new Date().toISOString(),
    tool: { name: TOOL_NAME, version: TOOL_VERSION, mode: "local" },
    file: {
      name: input.fileName,
      format,
      sizeBytes: bytes.byteLength,
      sha256,
    },
    disclosures: {
      containsSyntheticPerformer: Boolean(input.options.amazonSyntheticPerformer),
      digitalSourceType,
    },
    auditSnapshot: input.auditSnapshot,
    notice:
      "This receipt proves which metadata fields SKULint wrote, at which time, against the SHA-256 of the original file. No image data left the browser.",
  };

  return { bytes: output, receipt };
}

export function createReceiptFileName(fileName: string): string {
  const stem = fileName.replace(/\.[^.]+$/, "");
  return `${stem}.compliance-receipt.json`;
}

export function receiptAuditSnapshot(report: ImageAuditReport): ComplianceReceipt["auditSnapshot"] {
  return {
    score: report.score,
    status: report.overallStatus,
    issueIds: report.issues.map((issue) => `${issue.platform}:${issue.ruleId}`),
    platforms: report.platformsEvaluated,
  };
}
