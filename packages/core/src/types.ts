/**
 * Shared schema for SKULint. These types are the contract between the
 * browser worker, the CLI and the MCP server.
 */

export type PlatformId = "amazon" | "tiktok_shop" | "walmart" | "gmc" | "etsy";
export type SlotType = "main" | "secondary";
export type Severity = "error" | "warning" | "info" | "pass";
export type EngineLayer = "L1_PIXEL" | "L2_METADATA" | "L15_MEDIAPIPE" | "L3_BYOK_VLM";

export type OverlayType =
  | "white_heatmap"
  | "bbox_fill"
  | "safe_margin"
  | "crop_frame"
  | "region_box";

export type ImageFormat = "jpeg" | "png" | "webp" | "gif" | "avif" | "tiff" | "bmp" | "unknown";

export type CheckKind =
  | "pure_white_bg"
  | "subject_fill"
  | "edge_touch"
  | "cutout_halo"
  | "resolution"
  | "file_size"
  | "file_format"
  | "color_space"
  | "aspect_ratio"
  | "set_completeness"
  | "filename_convention"
  | "unedited_photo_reminder";

export type RuleParamValue = number | string | boolean | string[] | undefined;

export interface RuleDefinition {
  id: string;
  layer: EngineLayer;
  title: string;
  description: string;
  severity: Severity;
  slots: SlotType[];
  check: CheckKind;
  params: Record<string, RuleParamValue>;
  overlay?: OverlayType;
  fixAction?: AuditIssue["fixAction"];
  requiresHumanCheck?: boolean;
  policy?: string;
}

export interface PlatformRuleSet {
  platform: PlatformId;
  label: string;
  version: string;
  updatedAt: string;
  notes?: string;
  rules: RuleDefinition[];
}

export interface FixAction {
  type: "local_metadata_inject" | "commercial_autofix_cta";
  label: string;
}

export interface AuditIssue {
  ruleId: string;
  platform: PlatformId;
  layer: EngineLayer;
  severity: Severity;
  title: string;
  message: string;
  measuredValue?: string | number;
  expectedValue?: string | number;
  overlayType?: OverlayType;
  boundingBox?: [number, number, number, number];
  fixAction?: FixAction;
  requiresHumanCheck?: boolean;
}

export interface PixelBoundingBox {
  /** Normalised 0-1 coordinates: [x, y, width, height]. */
  box: [number, number, number, number];
  pixelWidth: number;
  pixelHeight: number;
}

export interface PixelMetrics {
  width: number;
  height: number;
  /** Non RGB(255,255,255) share of the background connected to the corners. */
  nonPureWhiteBgRatio: number;
  backgroundPixelCount: number;
  nonWhiteBackgroundPixels: number;
  /** Longest side of the subject bounding box divided by the longest image side. */
  subjectFillRatio: number;
  subjectBoundingBox: PixelBoundingBox | null;
  /** Share of the inner 4px cutout band made of low-saturation grey pixels. */
  haloPixelRatio: number;
  /** Pixels that are not pure white on the outermost 1px frame. */
  edgeTouchPixels: number;
  /** Pixels that are not pure white inside the 2.5% safe-margin band. */
  edgeBandPixels: number;
  edgeBandPixelCount: number;
  edgeBandRatio: number;
  foregroundPixelCount: number;
  meanBackgroundDeviation: number;
  cornerColors: Array<[number, number, number]>;
  /** True only if at least one pixel actually has alpha < 255. */
  hasTransparentPixels?: boolean;
}

export interface MetadataInfo {
  format: ImageFormat;
  width: number;
  height: number;
  colorSpace: "sRGB" | "CMYK" | "Grayscale" | "Unknown";
  hasIccProfile: boolean;
  hasAlpha: boolean;
  frameCount: number;
  xmpPresent: boolean;
  amazonSyntheticPerformer: boolean;
  iptcDigitalSourceType?: string;
}

export interface ImageDimensions {
  width: number;
  height: number;
  fileSizeBytes: number;
  format: ImageFormat;
  colorSpace: string;
}

export interface PlatformSummary {
  platform: PlatformId;
  evaluatedRules: number;
  passedRules: number;
  errorCount: number;
  warningCount: number;
  infoCount: number;
  status: "pass" | "warning" | "high_risk_suppression";
}

export interface ImageAuditReport {
  fileName: string;
  sha256: string;
  dimensions: ImageDimensions;
  score: number;
  overallStatus: "pass" | "warning" | "high_risk_suppression";
  issues: AuditIssue[];
  metadata: {
    hasAmazonSyntheticXmp: boolean;
    iptcDigitalSourceType?: string;
    xmpPresent?: boolean;
    hasIccProfile?: boolean;
    hasAlpha?: boolean;
    frameCount?: number;
  };
  metrics: {
    nonPureWhiteBgRatio?: number;
    subjectFillRatio?: number;
    haloPixelRatio?: number;
    hasPersonOrHand?: boolean;
    edgeTouchPixels?: number;
    edgeBandRatio?: number;
    megapixels?: number;
    shortestSide?: number;
    subjectBoundingBox?: [number, number, number, number];
  };
  timestamp: string;
  platformsEvaluated: PlatformId[];
  platformSummaries: PlatformSummary[];
  ruleVersions: Partial<Record<PlatformId, string>>;
  evaluatedRules: number;
  passedRules: number;
  durationMs?: number;
}

export interface BYOKConfig {
  provider: "openai" | "gemini" | "deepseek" | "openrouter" | "ollama" | "custom";
  baseUrl: string;
  apiKey: string;
  model: string;
}

export interface HeatmapData {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}

export interface PixelSource {
  data: Uint8ClampedArray | Uint8Array;
  width: number;
  height: number;
}

export interface LintImageInput {
  fileName: string;
  fileSizeBytes: number;
  imageWidth: number;
  imageHeight: number;
  format: ImageFormat;
  sha256: string;
  metadata: MetadataInfo;
  pixels: PixelSource;
  platforms: PlatformId[];
  slot: SlotType;
  /** Number of images loaded for the current SKU. Used by set-completeness rules. */
  batchCount?: number;
}

export interface LintImageResult {
  report: ImageAuditReport;
  metrics: PixelMetrics;
  heatmap: HeatmapData;
}

export type DisclosureType =
  | "amazon_synthetic_performer"
  | "gmc_composite_synthetic";

export interface DisclosureOptions {
  amazonSyntheticPerformer?: boolean;
  digitalSourceType?:
    | "compositeSynthetic"
    | "trainedAlgorithmicMedia"
    | "algorithmicMedia";
}

export interface ComplianceReceipt {
  schema: "skulint.compliance-receipt/1.0";
  generatedAt: string;
  tool: {
    name: "SKULint";
    version: string;
    mode: "local";
  };
  file: {
    name: string;
    format: ImageFormat;
    sizeBytes: number;
    sha256: string;
  };
  disclosures: {
    containsSyntheticPerformer: boolean;
    digitalSourceType?: string;
  };
  auditSnapshot?: {
    score: number;
    status: ImageAuditReport["overallStatus"];
    issueIds: string[];
    platforms: PlatformId[];
  };
  notice: string;
}
