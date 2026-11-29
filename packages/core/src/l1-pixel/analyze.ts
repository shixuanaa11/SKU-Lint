import type { HeatmapData, PixelMetrics, PixelSource } from "../types";

/**
 * L1 deterministic pixel engine.
 *
 * Everything here is synchronous, allocation-light and dependency-free so it can
 * run unchanged in a Web Worker, a Node CLI or an MCP server. Colours are
 * treated as straight sRGB bytes; no colour management is applied here because
 * an embedded ICC profile is already validated by the L2 layer.
 */

const BACKGROUND_TOLERANCE = 235;
const BACKGROUND_STEP_LIMIT = 6;
const BACKGROUND_SEED_DRIFT = 16;
const EDGE_TRANSITION_RING_PX = 3;
const HALO_RING_PX = 4;
const LIGHT_PRODUCT_LUM_THRESHOLD = 185;
const HALO_INTERIOR_CONTRAST = 30;
const SAFE_MARGIN_RATIO = 0.025;
const HEATMAP_COLOR: [number, number, number] = [255, 0, 127];
const HEATMAP_ALPHA = 190;

function isTransparent(data: Uint8ClampedArray | Uint8Array, offset: number): boolean {
  return data[offset + 3] < 16;
}

function isNearWhite(data: Uint8ClampedArray | Uint8Array, offset: number): boolean {
  return (
    data[offset + 3] >= 250 &&
    data[offset] >= BACKGROUND_TOLERANCE &&
    data[offset + 1] >= BACKGROUND_TOLERANCE &&
    data[offset + 2] >= BACKGROUND_TOLERANCE
  );
}

function isPureWhite(data: Uint8ClampedArray | Uint8Array, offset: number): boolean {
  return (
    data[offset] === 255 &&
    data[offset + 1] === 255 &&
    data[offset + 2] === 255 &&
    data[offset + 3] === 255
  );
}

function floodFillBackground(
  data: Uint8ClampedArray | Uint8Array,
  width: number,
  height: number,
): Uint8Array {
  const total = width * height;
  const background = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  let seedR = 255;
  let seedG = 255;
  let seedB = 255;
  let seedCount = 0;
  let transparentMode = false;

  const seed = (x: number, y: number) => {
    const index = y * width + x;
    if (background[index] === 1) return;
    const offset = index * 4;
    if (isTransparent(data, offset)) {
      transparentMode = true;
      background[index] = 1;
      queue[tail++] = index;
      return;
    }
    if (!isNearWhite(data, offset)) return;
    if (seedCount === 0) {
      seedR = data[offset];
      seedG = data[offset + 1];
      seedB = data[offset + 2];
    } else {
      seedR = Math.round((seedR * seedCount + data[offset]) / (seedCount + 1));
      seedG = Math.round((seedG * seedCount + data[offset + 1]) / (seedCount + 1));
      seedB = Math.round((seedB * seedCount + data[offset + 2]) / (seedCount + 1));
    }
    seedCount++;
    background[index] = 1;
    queue[tail++] = index;
  };

  seed(0, 0);
  seed(width - 1, 0);
  seed(0, height - 1);
  seed(width - 1, height - 1);

  // If the subject covers every corner, fall back to any near-white or transparent
  // border pixel so a product shot cropped at the corner still gets a background mask.
  if (tail === 0) {
    for (let x = 0; x < width; x++) {
      seed(x, 0);
      seed(x, height - 1);
    }
    for (let y = 0; y < height; y++) {
      seed(0, y);
      seed(width - 1, y);
    }
  }

  const canExpand = (curOffset: number, nextOffset: number): boolean => {
    if (transparentMode && isTransparent(data, curOffset)) {
      return isTransparent(data, nextOffset);
    }
    if (!isNearWhite(data, nextOffset)) return false;
    const nr = data[nextOffset];
    const ng = data[nextOffset + 1];
    const nb = data[nextOffset + 2];
    const stepDiff = Math.max(
      Math.abs(nr - data[curOffset]),
      Math.abs(ng - data[curOffset + 1]),
      Math.abs(nb - data[curOffset + 2]),
    );
    if (stepDiff > BACKGROUND_STEP_LIMIT) return false;
    const seedDiff = Math.max(
      Math.abs(nr - seedR),
      Math.abs(ng - seedG),
      Math.abs(nb - seedB),
    );
    return seedDiff <= BACKGROUND_SEED_DRIFT;
  };

  while (head < tail) {
    const index = queue[head++];
    const curOffset = index * 4;
    const x = index % width;
    const y = (index / width) | 0;

    if (x > 0) {
      const next = index - 1;
      if (background[next] === 0 && canExpand(curOffset, next * 4)) {
        background[next] = 1;
        queue[tail++] = next;
      }
    }
    if (x < width - 1) {
      const next = index + 1;
      if (background[next] === 0 && canExpand(curOffset, next * 4)) {
        background[next] = 1;
        queue[tail++] = next;
      }
    }
    if (y > 0) {
      const next = index - width;
      if (background[next] === 0 && canExpand(curOffset, next * 4)) {
        background[next] = 1;
        queue[tail++] = next;
      }
    }
    if (y < height - 1) {
      const next = index + width;
      if (background[next] === 0 && canExpand(curOffset, next * 4)) {
        background[next] = 1;
        queue[tail++] = next;
      }
    }
  }

  return background;
}

/**
 * Two-pass chamfer distance transform: distance in pixels from every foreground
 * pixel to the nearest background pixel. Used to measure the grey band that sits
 * just inside a cutout edge.
 */
function distanceFromBackground(
  background: Uint8Array,
  width: number,
  height: number,
): Float32Array {
  const total = width * height;
  const INF = 1e6;
  const distance = new Float32Array(total);

  for (let i = 0; i < total; i++) {
    distance[i] = background[i] === 1 ? 0 : INF;
  }

  const diagonal = Math.SQRT2;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const index = y * width + x;
      if (distance[index] === 0) continue;

      let best = distance[index];
      if (x > 0) best = Math.min(best, distance[index - 1] + 1);
      if (y > 0) {
        best = Math.min(best, distance[index - width] + 1);
        if (x > 0) best = Math.min(best, distance[index - width - 1] + diagonal);
        if (x < width - 1) best = Math.min(best, distance[index - width + 1] + diagonal);
      }
      distance[index] = best;
    }
  }

  for (let y = height - 1; y >= 0; y--) {
    for (let x = width - 1; x >= 0; x--) {
      const index = y * width + x;
      if (distance[index] === 0) continue;

      let best = distance[index];
      if (x < width - 1) best = Math.min(best, distance[index + 1] + 1);
      if (y < height - 1) {
        best = Math.min(best, distance[index + width] + 1);
        if (x < width - 1) best = Math.min(best, distance[index + width + 1] + diagonal);
        if (x > 0) best = Math.min(best, distance[index + width - 1] + diagonal);
      }
      distance[index] = best;
    }
  }

  return distance;
}

export interface PixelAnalysis {
  metrics: PixelMetrics;
  heatmap: HeatmapData;
}

export function analyzePixels(source: PixelSource): PixelAnalysis {
  const { data, width, height } = source;
  if (data.length !== width * height * 4) {
    throw new Error(
      `Pixel buffer mismatch: expected ${width * height * 4} bytes, received ${data.length}`,
    );
  }

  const total = width * height;
  const background = floodFillBackground(data, width, height);

  const allCornersPureWhite =
    isPureWhite(data, 0) &&
    isPureWhite(data, (width - 1) * 4) &&
    isPureWhite(data, (height - 1) * width * 4) &&
    isPureWhite(data, ((height - 1) * width + width - 1) * 4);

  const hasForegroundNearby = (cx: number, cy: number, radius: number): boolean => {
    const minY = Math.max(0, cy - radius);
    const maxY = Math.min(height - 1, cy + radius);
    const minX = Math.max(0, cx - radius);
    const maxX = Math.min(width - 1, cx + radius);
    for (let ny = minY; ny <= maxY; ny++) {
      const row = ny * width;
      for (let nx = minX; nx <= maxX; nx++) {
        if (background[row + nx] === 0) return true;
      }
    }
    return false;
  };

  let backgroundPixelCount = 0;
  let nonWhiteBackgroundPixels = 0;
  let deviationSum = 0;
  let hasTransparentPixels = false;

  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  let foregroundPixelCount = 0;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const index = y * width + x;
      const offset = index * 4;
      if (data[offset + 3] < 255) {
        hasTransparentPixels = true;
      }

      if (background[index] === 1) {
        backgroundPixelCount++;
        if (!isPureWhite(data, offset)) {
          // On genuine pure-white backdrops (all 4 corners = RGB 255), forgive subtle
          // JPEG DCT ringing / anti-aliasing pixels immediately adjacent to the subject.
          const isEdgeCompressionArtifact =
            allCornersPureWhite &&
            data[offset + 3] === 255 &&
            data[offset] >= 246 &&
            data[offset + 1] >= 246 &&
            data[offset + 2] >= 246 &&
            hasForegroundNearby(x, y, EDGE_TRANSITION_RING_PX);

          if (!isEdgeCompressionArtifact) {
            nonWhiteBackgroundPixels++;
            deviationSum += Math.max(
              255 - data[offset],
              255 - data[offset + 1],
              255 - data[offset + 2],
              data[offset + 3] === 255 ? 0 : 255,
            );
          }
        }
        continue;
      }

      foregroundPixelCount++;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }

  const backgroundEmpty = backgroundPixelCount === 0;
  const nonPureWhiteBgRatio = backgroundEmpty
    ? 1
    : nonWhiteBackgroundPixels / backgroundPixelCount;

  let subjectBoundingBox: PixelMetrics["subjectBoundingBox"] = null;
  let subjectFillRatio = 0;
  if (maxX >= minX && maxY >= minY) {
    const boxWidth = maxX - minX + 1;
    const boxHeight = maxY - minY + 1;
    subjectBoundingBox = {
      box: [minX / width, minY / height, boxWidth / width, boxHeight / height],
      pixelWidth: boxWidth,
      pixelHeight: boxHeight,
    };
    subjectFillRatio = Math.max(boxWidth / width, boxHeight / height);
  }

  // Outer 1px frame.
  let edgeTouchPixels = 0;
  for (let x = 0; x < width; x++) {
    if (!isPureWhite(data, x * 4)) edgeTouchPixels++;
    if (!isPureWhite(data, ((height - 1) * width + x) * 4)) edgeTouchPixels++;
  }
  for (let y = 1; y < height - 1; y++) {
    if (!isPureWhite(data, y * width * 4)) edgeTouchPixels++;
    if (!isPureWhite(data, (y * width + width - 1) * 4)) edgeTouchPixels++;
  }

  // Outer 2.5% safe-margin band.
  const band = Math.max(1, Math.round(Math.min(width, height) * SAFE_MARGIN_RATIO));
  let edgeBandPixels = 0;
  let edgeBandPixelCount = 0;
  for (let y = 0; y < height; y++) {
    const inVerticalBand = y < band || y >= height - band;
    for (let x = 0; x < width; x++) {
      const inBand = inVerticalBand || x < band || x >= width - band;
      if (!inBand) continue;
      edgeBandPixelCount++;
      if (!isPureWhite(data, (y * width + x) * 4)) edgeBandPixels++;
    }
  }

  // Grey fringe inside the cutout edge, calibrated against the product interior
  // so naturally white/silver/light-grey products are not flagged as cutout halos.
  const distance = distanceFromBackground(background, width, height);
  let interiorLumSum = 0;
  let interiorCount = 0;
  for (let i = 0; i < total; i++) {
    if (background[i] === 1) continue;
    if (distance[i] <= HALO_RING_PX + 1.5) continue;
    const offset = i * 4;
    interiorLumSum +=
      0.299 * data[offset] + 0.587 * data[offset + 1] + 0.114 * data[offset + 2];
    interiorCount++;
  }
  const interiorMeanLum = interiorCount > 0 ? interiorLumSum / interiorCount : 0;
  const isLightColoredProduct = interiorCount > 0 && interiorMeanLum >= LIGHT_PRODUCT_LUM_THRESHOLD;

  let haloBandPixels = 0;
  let haloPixels = 0;
  for (let i = 0; i < total; i++) {
    if (background[i] === 1) continue;
    // Skip the single-pixel anti-aliasing rim (distance <= 1) and measure 2-4px inward
    // so clean curved/JPEG-compressed edges are not confused with a multi-pixel grey cutout fringe.
    if (distance[i] <= 1.05 || distance[i] > HALO_RING_PX + 0.5) continue;
    haloBandPixels++;

    if (isLightColoredProduct) continue;

    const offset = i * 4;
    const r = data[offset];
    const g = data[offset + 1];
    const b = data[offset + 2];
    const min = Math.min(r, g, b);
    const max = Math.max(r, g, b);
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    if (
      min >= 200 &&
      max <= 253 &&
      max - min <= 14 &&
      (interiorCount === 0 || lum - interiorMeanLum >= HALO_INTERIOR_CONTRAST)
    ) {
      haloPixels++;
    }
  }

  const heatmapData = new Uint8ClampedArray(total * 4);
  for (let i = 0; i < total; i++) {
    if (background[i] !== 1) continue;
    const offset = i * 4;
    if (isPureWhite(data, offset)) continue;
    heatmapData[offset] = HEATMAP_COLOR[0];
    heatmapData[offset + 1] = HEATMAP_COLOR[1];
    heatmapData[offset + 2] = HEATMAP_COLOR[2];
    heatmapData[offset + 3] = HEATMAP_ALPHA;
  }

  const metrics: PixelMetrics = {
    width,
    height,
    nonPureWhiteBgRatio,
    backgroundPixelCount,
    nonWhiteBackgroundPixels,
    subjectFillRatio,
    subjectBoundingBox,
    haloPixelRatio: haloBandPixels === 0 ? 0 : haloPixels / haloBandPixels,
    edgeTouchPixels,
    edgeBandPixels,
    edgeBandPixelCount,
    edgeBandRatio: edgeBandPixelCount === 0 ? 0 : edgeBandPixels / edgeBandPixelCount,
    foregroundPixelCount,
    meanBackgroundDeviation:
      nonWhiteBackgroundPixels === 0 ? 0 : deviationSum / nonWhiteBackgroundPixels,
    cornerColors: [
      [data[0], data[1], data[2]],
      [data[(width - 1) * 4], data[(width - 1) * 4 + 1], data[(width - 1) * 4 + 2]],
      [data[(height - 1) * width * 4], data[(height - 1) * width * 4 + 1], data[(height - 1) * width * 4 + 2]],
      [
        data[((height - 1) * width + width - 1) * 4],
        data[((height - 1) * width + width - 1) * 4 + 1],
        data[((height - 1) * width + width - 1) * 4 + 2],
      ],
    ],
    hasTransparentPixels,
  };

  return {
    metrics,
    heatmap: { width, height, data: heatmapData },
  };
}
