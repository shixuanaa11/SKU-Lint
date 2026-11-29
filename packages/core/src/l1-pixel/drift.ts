import type { PixelSource } from "../types";
import { analyzePixels } from "./analyze";
import { deltaE2000, deltaEToSeverity } from "./ciede2000";

export interface LocalDriftOptions {
  /** Normalized [x, y] (0-1) click point on the original image to sample subject color. */
  originalPoint?: [number, number] | null;
  /** Normalized [x, y] (0-1) click point on the AI-generated image to sample subject color. */
  generatedPoint?: [number, number] | null;
}

export interface LocalDriftResult {
  originalDominantRgb: [number, number, number];
  generatedDominantRgb: [number, number, number];
  deltaE: number;
  colorSeverity: "pass" | "warning" | "error";
  structuralSimilarity: number;
  originalFillRatio: number;
  generatedFillRatio: number;
  fillRatioDelta: number;
  samplingMode: "point" | "auto_foreground";
}

export interface DuplicatePair {
  aIndex: number;
  bIndex: number;
  aName: string;
  bName: string;
  similarity: number;
}

const NEAR_WHITE = 238;

function isBackgroundCandidate(r: number, g: number, b: number, a: number): boolean {
  return a < 16 || (r >= NEAR_WHITE && g >= NEAR_WHITE && b >= NEAR_WHITE);
}

/**
 * Samples the dominant RGB color either around a user-selected point (with
 * local color-similarity region growing) or across the detected foreground.
 */
export function extractDominantRgb(
  source: PixelSource,
  normalizedPoint?: [number, number] | null,
): [number, number, number] {
  const { data, width, height } = source;
  if (width <= 0 || height <= 0) return [128, 128, 128];

  if (normalizedPoint) {
    const cx = Math.max(0, Math.min(width - 1, Math.round(normalizedPoint[0] * (width - 1))));
    const cy = Math.max(0, Math.min(height - 1, Math.round(normalizedPoint[1] * (height - 1))));
    const radius = Math.max(4, Math.round(Math.min(width, height) * 0.04));

    const centerOffset = (cy * width + cx) * 4;
    const cr = data[centerOffset] ?? 128;
    const cg = data[centerOffset + 1] ?? 128;
    const cb = data[centerOffset + 2] ?? 128;

    let rSum = 0;
    let gSum = 0;
    let bSum = 0;
    let count = 0;

    const minY = Math.max(0, cy - radius);
    const maxY = Math.min(height - 1, cy + radius);
    const minX = Math.max(0, cx - radius);
    const maxX = Math.min(width - 1, cx + radius);

    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const dx = x - cx;
        const dy = y - cy;
        if (dx * dx + dy * dy > radius * radius) continue;
        const offset = (y * width + x) * 4;
        const r = data[offset] ?? 0;
        const g = data[offset + 1] ?? 0;
        const b = data[offset + 2] ?? 0;
        const a = data[offset + 3] ?? 255;
        if (a < 16) continue;
        const dist = Math.abs(r - cr) + Math.abs(g - cg) + Math.abs(b - cb);
        if (dist <= 95) {
          rSum += r;
          gSum += g;
          bSum += b;
          count++;
        }
      }
    }

    if (count > 0) {
      return [
        Math.round(rSum / count),
        Math.round(gSum / count),
        Math.round(bSum / count),
      ];
    }
    return [cr, cg, cb];
  }

  // Automatic foreground dominant color via quantized 4x4x4 RGB histogram
  const buckets = new Int32Array(64);
  const rSums = new Float64Array(64);
  const gSums = new Float64Array(64);
  const bSums = new Float64Array(64);
  let fgCount = 0;

  const step = Math.max(1, Math.floor(Math.sqrt((width * height) / 40_000)));
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const offset = (y * width + x) * 4;
      const r = data[offset] ?? 0;
      const g = data[offset + 1] ?? 0;
      const b = data[offset + 2] ?? 0;
      const a = data[offset + 3] ?? 255;
      if (isBackgroundCandidate(r, g, b, a)) continue;
      const bin = ((r >> 6) << 4) | ((g >> 6) << 2) | (b >> 6);
      buckets[bin] = (buckets[bin] ?? 0) + 1;
      rSums[bin] = (rSums[bin] ?? 0) + r;
      gSums[bin] = (gSums[bin] ?? 0) + g;
      bSums[bin] = (bSums[bin] ?? 0) + b;
      fgCount++;
    }
  }

  if (fgCount === 0) {
    // Fallback to center pixel average
    return extractDominantRgb(source, [0.5, 0.5]);
  }

  let bestBin = 0;
  let bestCount = -1;
  for (let i = 0; i < 64; i++) {
    const c = buckets[i] ?? 0;
    if (c > bestCount) {
      bestCount = c;
      bestBin = i;
    }
  }

  if (bestCount <= 0) return [128, 128, 128];
  return [
    Math.round((rSums[bestBin] ?? 0) / bestCount),
    Math.round((gSums[bestBin] ?? 0) / bestCount),
    Math.round((bSums[bestBin] ?? 0) / bestCount),
  ];
}

/**
 * Samples dominant RGB color inside an optional normalized bounding box,
 * optionally excluding pixels similar to the image's corner/border background
 * (useful when comparing a white-bg studio shot against a lifestyle AI scene).
 */
function extractDominantRgbInRegion(
  source: PixelSource,
  box: [number, number, number, number],
  excludeColors: ReadonlyArray<[number, number, number]>,
): [number, number, number] | null {
  const { data, width, height } = source;
  const insetX = box[2] * 0.12;
  const insetY = box[3] * 0.12;
  const minX = Math.max(0, Math.floor((box[0] + insetX) * width));
  const maxX = Math.min(width - 1, Math.ceil((box[0] + box[2] - insetX) * width));
  const minY = Math.max(0, Math.floor((box[1] + insetY) * height));
  const maxY = Math.min(height - 1, Math.ceil((box[1] + box[3] - insetY) * height));

  const buckets = new Int32Array(64);
  const rSums = new Float64Array(64);
  const gSums = new Float64Array(64);
  const bSums = new Float64Array(64);
  let fgCount = 0;

  const regionArea = Math.max(1, (maxX - minX + 1) * (maxY - minY + 1));
  const step = Math.max(1, Math.floor(Math.sqrt(regionArea / 25_000)));

  for (let y = minY; y <= maxY; y += step) {
    for (let x = minX; x <= maxX; x += step) {
      const offset = (y * width + x) * 4;
      const r = data[offset] ?? 0;
      const g = data[offset + 1] ?? 0;
      const b = data[offset + 2] ?? 0;
      const a = data[offset + 3] ?? 255;
      if (isBackgroundCandidate(r, g, b, a)) continue;

      let matchesBorder = false;
      for (const [br, bg, bb] of excludeColors) {
        if (Math.abs(r - br) + Math.abs(g - bg) + Math.abs(b - bb) <= 45) {
          matchesBorder = true;
          break;
        }
      }
      if (matchesBorder) continue;

      const bin = ((r >> 6) << 4) | ((g >> 6) << 2) | (b >> 6);
      buckets[bin] = (buckets[bin] ?? 0) + 1;
      rSums[bin] = (rSums[bin] ?? 0) + r;
      gSums[bin] = (gSums[bin] ?? 0) + g;
      bSums[bin] = (bSums[bin] ?? 0) + b;
      fgCount++;
    }
  }

  if (fgCount === 0) return null;

  let bestBin = 0;
  let bestCount = -1;
  for (let i = 0; i < 64; i++) {
    const c = buckets[i] ?? 0;
    if (c > bestCount) {
      bestCount = c;
      bestBin = i;
    }
  }

  if (bestCount <= 0) return null;
  return [
    Math.round((rSums[bestBin] ?? 0) / bestCount),
    Math.round((gSums[bestBin] ?? 0) / bestCount),
    Math.round((bSums[bestBin] ?? 0) / bestCount),
  ];
}

/**
 * Computes a deterministic 128-dim perceptual descriptor (8x8 foreground
 * silhouette/darkness grid + 64-bin foreground-only RGB color histogram)
 * normalized to unit length. Excluding pure-white background prevents
 * unrelated white-background SKU photos from collapsing to >90% similarity.
 */
export function computeImageEmbedding(source: PixelSource): number[] {
  const { data, width, height } = source;
  const gridSize = 8;
  const vector = new Array<number>(gridSize * gridSize + 64).fill(0);
  if (width <= 0 || height <= 0) return vector;

  const cellCounts = new Int32Array(gridSize * gridSize);
  const stepX = Math.max(1, Math.floor(width / 128));
  const stepY = Math.max(1, Math.floor(height / 128));
  let fgPixels = 0;

  for (let y = 0; y < height; y += stepY) {
    const gy = Math.min(gridSize - 1, Math.floor((y / height) * gridSize));
    for (let x = 0; x < width; x += stepX) {
      const gx = Math.min(gridSize - 1, Math.floor((x / width) * gridSize));
      const offset = (y * width + x) * 4;
      const r = data[offset] ?? 0;
      const g = data[offset + 1] ?? 0;
      const b = data[offset + 2] ?? 0;
      const a = data[offset + 3] ?? 255;

      const cellIdx = gy * gridSize + gx;
      cellCounts[cellIdx] = (cellCounts[cellIdx] ?? 0) + 1;

      if (isBackgroundCandidate(r, g, b, a)) continue;

      // Foreground silhouette & darkness contribution (0 for pure white background)
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      vector[cellIdx] = (vector[cellIdx] ?? 0) + (0.65 + 0.35 * (1 - lum));

      const bin = ((r >> 6) << 4) | ((g >> 6) << 2) | (b >> 6);
      const histIdx = gridSize * gridSize + bin;
      vector[histIdx] = (vector[histIdx] ?? 0) + 1;
      fgPixels++;
    }
  }

  // Fallback for blank/all-white images so the descriptor stays non-zero
  if (fgPixels === 0) {
    for (let i = 0; i < gridSize * gridSize; i++) vector[i] = 1 / gridSize;
    return vector;
  }

  for (let i = 0; i < gridSize * gridSize; i++) {
    const count = cellCounts[i] ?? 0;
    vector[i] = count > 0 ? ((vector[i] ?? 0) / count) * 1.35 : 0;
  }

  let histTotal = 0;
  for (let i = gridSize * gridSize; i < vector.length; i++) {
    histTotal += vector[i] ?? 0;
  }
  if (histTotal > 0) {
    for (let i = gridSize * gridSize; i < vector.length; i++) {
      vector[i] = ((vector[i] ?? 0) / histTotal) * 3.0;
    }
  }

  // L2 normalize
  let normSq = 0;
  for (const val of vector) normSq += val * val;
  const norm = Math.sqrt(normSq);
  if (norm > 0) {
    for (let i = 0; i < vector.length; i++) {
      vector[i] = (vector[i] ?? 0) / norm;
    }
  }

  return vector;
}

export function cosineSimilarity(a: readonly number[], b: readonly number[]): number {
  const len = Math.min(a.length, b.length);
  if (len === 0) return 0;
  let dot = 0;
  let magA = 0;
  let magB = 0;
  for (let i = 0; i < len; i++) {
    const va = a[i] ?? 0;
    const vb = b[i] ?? 0;
    dot += va * vb;
    magA += va * va;
    magB += vb * vb;
  }
  const denom = Math.sqrt(magA) * Math.sqrt(magB);
  if (denom === 0) return 0;
  return Math.max(0, Math.min(1, dot / denom));
}

export function findDuplicatePairs(
  items: ReadonlyArray<{ fileName: string; embedding: readonly number[] }>,
  threshold = 0.9,
): DuplicatePair[] {
  const pairs: DuplicatePair[] = [];
  for (let i = 0; i < items.length; i++) {
    const a = items[i];
    if (!a) continue;
    for (let j = i + 1; j < items.length; j++) {
      const b = items[j];
      if (!b) continue;
      const similarity = cosineSimilarity(a.embedding, b.embedding);
      if (similarity >= threshold) {
        pairs.push({
          aIndex: i,
          bIndex: j,
          aName: a.fileName,
          bName: b.fileName,
          similarity,
        });
      }
    }
  }
  pairs.sort((x, y) => y.similarity - x.similarity);
  return pairs;
}

export function compareDriftLocal(
  original: PixelSource,
  generated: PixelSource,
  options: LocalDriftOptions = {},
): LocalDriftResult {
  const origAnalysis = analyzePixels(original);
  const genAnalysis = analyzePixels(generated);

  const samplingMode =
    options.originalPoint || options.generatedPoint ? "point" : "auto_foreground";

  const originalDominantRgb = extractDominantRgb(original, options.originalPoint);
  const genTotalPixels = Math.max(1, generated.width * generated.height);
  const genIsLifestyleScene =
    !options.generatedPoint &&
    genAnalysis.metrics.backgroundPixelCount / genTotalPixels < 0.05 &&
    origAnalysis.metrics.subjectBoundingBox !== null;

  const generatedDominantRgb =
    (genIsLifestyleScene && origAnalysis.metrics.subjectBoundingBox
      ? extractDominantRgbInRegion(
          generated,
          origAnalysis.metrics.subjectBoundingBox.box,
          genAnalysis.metrics.cornerColors,
        )
      : null) ?? extractDominantRgb(generated, options.generatedPoint);

  const deltaE = deltaE2000(originalDominantRgb, generatedDominantRgb);
  const colorSeverity = deltaEToSeverity(deltaE);

  const origVec = computeImageEmbedding(original);
  const genVec = computeImageEmbedding(generated);
  const structuralSimilarity = cosineSimilarity(origVec, genVec);

  return {
    originalDominantRgb,
    generatedDominantRgb,
    deltaE,
    colorSeverity,
    structuralSimilarity,
    originalFillRatio: origAnalysis.metrics.subjectFillRatio,
    generatedFillRatio: genAnalysis.metrics.subjectFillRatio,
    fillRatioDelta: Math.abs(
      origAnalysis.metrics.subjectFillRatio - genAnalysis.metrics.subjectFillRatio,
    ),
    samplingMode,
  };
}
