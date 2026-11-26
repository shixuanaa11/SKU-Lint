import type { ImageFormat, MetadataInfo } from "../types";
import {
  ascii,
  be16,
  be32,
  detectFormat,
  readDimensions,
  toBytes,
} from "./image-bytes";

const XMP_JPEG_NAMESPACE = "http://ns.adobe.com/xap/1.0/\0";
const XMP_JPEG_NAMESPACE_LENGTH = 29;

export interface ParsedImageMetadata extends MetadataInfo {
  xmpPacket?: string;
}

function decodeText(data: Uint8Array): string {
  if (data.length >= 2 && data[0] === 0xff && data[1] === 0xfe) {
    return new TextDecoder("utf-16le").decode(data);
  }
  if (data.length >= 2 && data[0] === 0xfe && data[1] === 0xff) {
    return new TextDecoder("utf-16be").decode(data);
  }
  return new TextDecoder("utf-8").decode(data);
}

function extractDigitalSourceType(xmp: string): string | undefined {
  const attribute = xmp.match(
    /Iptc4xmpExt:DigitalSourceType\s*=\s*["']([^"']+)["']/i,
  );
  if (attribute?.[1]) return attribute[1].trim();

  const element = xmp.match(
    /<Iptc4xmpExt:DigitalSourceType[^>]*>([^<]+)<\/Iptc4xmpExt:DigitalSourceType>/i,
  );
  if (element?.[1]) return element[1].trim();

  return undefined;
}

function makeMetadata(
  format: ImageFormat,
  dimensions: { width: number; height: number } | null,
  overrides: Partial<ParsedImageMetadata> = {},
): ParsedImageMetadata {
  return {
    format,
    width: dimensions?.width ?? 0,
    height: dimensions?.height ?? 0,
    colorSpace: "sRGB",
    hasIccProfile: false,
    hasAlpha: false,
    frameCount: 1,
    xmpPresent: false,
    amazonSyntheticPerformer: false,
    ...overrides,
  };
}

function parseJpeg(bytes: Uint8Array): ParsedImageMetadata {
  const dimensions = readDimensions(bytes, "jpeg");
  const iccChunks: Array<{ sequence: number; data: Uint8Array }> = [];
  let xmp: string | undefined;
  let components = 0;

  let offset = 2;
  while (offset + 4 < bytes.length) {
    if (bytes[offset] !== 0xff) {
      offset++;
      continue;
    }
    const marker = bytes[offset + 1];
    const segmentStart = offset;
    offset += 2;

    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      continue;
    }
    if (marker === 0xd9 || marker === 0xda) break;
    if (offset + 2 > bytes.length) break;

    const length = be16(bytes, offset);
    if (length < 2) break;
    const payloadStart = offset + 2;
    const payloadLength = length - 2;

    if (marker === 0xe1 && payloadLength > XMP_JPEG_NAMESPACE_LENGTH) {
      const namespace = ascii(bytes, payloadStart, XMP_JPEG_NAMESPACE_LENGTH);
      if (namespace === XMP_JPEG_NAMESPACE) {
        xmp = decodeText(
          bytes.subarray(
            payloadStart + XMP_JPEG_NAMESPACE_LENGTH,
            segmentStart + 2 + length,
          ),
        );
      }
    }

    if (marker === 0xe2 && payloadLength > 14) {
      if (ascii(bytes, payloadStart, 12) === "ICC_PROFILE\0") {
        const sequence = bytes[payloadStart + 12] ?? 0;
        iccChunks.push({
          sequence,
          data: bytes.subarray(payloadStart + 14, segmentStart + 2 + length),
        });
      }
    }

    const isSof =
      marker >= 0xc0 &&
      marker <= 0xcf &&
      marker !== 0xc4 &&
      marker !== 0xc8 &&
      marker !== 0xcc;
    if (isSof && payloadLength >= 6) {
      components = bytes[payloadStart + 5] ?? 0;
    }

    offset += length;
  }

  let colorSpace: MetadataInfo["colorSpace"] = components === 4 ? "CMYK" : "sRGB";
  if (components === 1) colorSpace = "Grayscale";
  let hasIccProfile = false;

  if (iccChunks.length > 0) {
    iccChunks.sort((a, b) => a.sequence - b.sequence);
    const totalLength = iccChunks.reduce((sum, chunk) => sum + chunk.data.length, 0);
    const profile = new Uint8Array(totalLength);
    let cursor = 0;
    for (const chunk of iccChunks) {
      profile.set(chunk.data, cursor);
      cursor += chunk.data.length;
    }
    hasIccProfile = true;
    const signature = ascii(profile, 16, 4);
    if (signature === "CMYK") colorSpace = "CMYK";
    else if (signature === "GRAY") colorSpace = "Grayscale";
    else if (signature === "RGB ") colorSpace = "sRGB";
  }

  return makeMetadata("jpeg", dimensions, {
    colorSpace,
    hasIccProfile,
    xmpPresent: Boolean(xmp),
    xmpPacket: xmp,
    amazonSyntheticPerformer: Boolean(xmp?.includes("contains-synthetic-performer")),
    iptcDigitalSourceType: xmp ? extractDigitalSourceType(xmp) : undefined,
  });
}

function parsePng(bytes: Uint8Array): ParsedImageMetadata {
  const dimensions = readDimensions(bytes, "png");
  let offset = 8;
  let colorType = 2;
  let hasAlpha = false;
  let hasIccProfile = false;
  let frameCount = 1;
  let xmp: string | undefined;

  while (offset + 12 <= bytes.length) {
    const length = be32(bytes, offset);
    const type = ascii(bytes, offset + 4, 4);
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;
    if (dataEnd + 4 > bytes.length) break;
    const data = bytes.subarray(dataStart, dataEnd);

    if (type === "IHDR" && length >= 13) {
      colorType = data[9] ?? 2;
    } else if (type === "iCCP") {
      hasIccProfile = true;
    } else if (type === "tRNS") {
      hasAlpha = true;
    } else if (type === "acTL" && length >= 8) {
      frameCount = Math.max(2, be32(data, 0));
    } else if (type === "iTXt") {
      const zero = data.indexOf(0);
      if (zero > 0) {
        const keyword = ascii(data, 0, zero);
        if (keyword === "XML:com.adobe.xmp" && zero + 3 < data.length) {
          const compressionFlag = data[zero + 1] ?? 0;
          if (compressionFlag === 0) {
            const languageEnd = data.indexOf(0, zero + 3);
            const translatedEnd =
              languageEnd >= 0 ? data.indexOf(0, languageEnd + 1) : -1;
            if (translatedEnd >= 0) {
              xmp = decodeText(data.subarray(translatedEnd + 1));
            }
          }
        }
      }
    }

    offset = dataEnd + 4;
    if (type === "IEND") break;
  }

  if (colorType === 4 || colorType === 6) hasAlpha = true;
  const colorSpace: MetadataInfo["colorSpace"] =
    colorType === 0 || colorType === 4 ? "Grayscale" : "sRGB";

  return makeMetadata("png", dimensions, {
    colorSpace,
    hasIccProfile,
    hasAlpha,
    frameCount,
    xmpPresent: Boolean(xmp),
    xmpPacket: xmp,
    amazonSyntheticPerformer: Boolean(xmp?.includes("contains-synthetic-performer")),
    iptcDigitalSourceType: xmp ? extractDigitalSourceType(xmp) : undefined,
  });
}

function parseGif(bytes: Uint8Array): ParsedImageMetadata {
  const dimensions = readDimensions(bytes, "gif");
  let animated = false;
  let transparent = false;

  const signature = ascii(bytes, 0, 6);
  const trailer = `NETSCAPE2.0`;
  for (let i = 0; i + trailer.length <= bytes.length; i++) {
    if (ascii(bytes, i, trailer.length) === trailer) {
      animated = true;
      break;
    }
  }

  // Graphic Control Extension: 0x21 0xF9 0x04 <packed> ...
  for (let i = 0; i + 8 < bytes.length; i++) {
    if (bytes[i] === 0x21 && bytes[i + 1] === 0xf9 && bytes[i + 2] === 0x04) {
      if ((bytes[i + 3] ?? 0) & 0x01) transparent = true;
    }
  }

  return makeMetadata("gif", dimensions, {
    hasAlpha: transparent,
    frameCount: animated ? 2 : 1,
    colorSpace: "sRGB",
    xmpPresent: false,
  });
}

function parseWebp(bytes: Uint8Array): ParsedImageMetadata {
  const dimensions = readDimensions(bytes, "webp");
  let hasAlpha = false;
  let animated = false;
  let xmp: string | undefined;

  if (bytes.length >= 30 && ascii(bytes, 12, 4) === "VP8X") {
    const flags = bytes[20] ?? 0;
    hasAlpha = (flags & 0x10) !== 0;
    animated = (flags & 0x02) !== 0;
  }

  let offset = 12;
  while (offset + 8 <= bytes.length) {
    const type = ascii(bytes, offset, 4);
    const length = le32Safe(bytes, offset + 4);
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;
    if (dataEnd > bytes.length) break;
    if (type === "XMP ") {
      xmp = decodeText(bytes.subarray(dataStart, dataEnd));
    }
    offset = dataEnd + (length % 2);
  }

  return makeMetadata("webp", dimensions, {
    hasAlpha,
    frameCount: animated ? 2 : 1,
    xmpPresent: Boolean(xmp),
    xmpPacket: xmp,
    amazonSyntheticPerformer: Boolean(xmp?.includes("contains-synthetic-performer")),
    iptcDigitalSourceType: xmp ? extractDigitalSourceType(xmp) : undefined,
  });
}

function le32Safe(bytes: Uint8Array, offset: number): number {
  return (
    ((bytes[offset] ?? 0) |
      ((bytes[offset + 1] ?? 0) << 8) |
      ((bytes[offset + 2] ?? 0) << 16) |
      ((bytes[offset + 3] ?? 0) << 24)) >>>
    0
  );
}

/**
 * L2 metadata parser. Reads ICC colour space, XMP AI disclosure tags and the
 * animation/alpha flags that change platform eligibility. No external EXIF
 * library is needed for these specific fields, which keeps the worker bundle at
 * zero dependencies.
 */
export function parseImageMetadata(
  input: ArrayBuffer | Uint8Array,
): ParsedImageMetadata {
  const bytes = toBytes(input);
  const format = detectFormat(bytes);

  switch (format) {
    case "jpeg":
      return parseJpeg(bytes);
    case "png":
      return parsePng(bytes);
    case "gif":
      return parseGif(bytes);
    case "webp":
      return parseWebp(bytes);
    default:
      return makeMetadata(format, readDimensions(bytes, format), {
        colorSpace: "Unknown",
      });
  }
}
