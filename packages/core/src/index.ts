export type {
  PlatformId,
  PlatformSummary,
  SlotType,
  Severity,
  EngineLayer,
  OverlayType,
  ImageFormat,
  CheckKind,
  RuleDefinition,
  PlatformRuleSet,
  AuditIssue,
  ImageAuditReport,
  PixelMetrics,
  MetadataInfo,
  HeatmapData,
  PixelSource,
  LintImageInput,
  LintImageResult,
  BYOKConfig,
  DisclosureType,
  DisclosureOptions,
  ComplianceReceipt,
} from "./types";

export { analyzePixels } from "./l1-pixel/analyze";
export type { PixelAnalysis } from "./l1-pixel/analyze";
export { deltaE2000, deltaEToSeverity, rgbToLab } from "./l1-pixel/ciede2000";
export {
  compareDriftLocal,
  computeImageEmbedding,
  cosineSimilarity,
  extractDominantRgb,
  findDuplicatePairs,
} from "./l1-pixel/drift";
export type {
  DuplicatePair,
  LocalDriftOptions,
  LocalDriftResult,
} from "./l1-pixel/drift";

export {
  BYOK_PROVIDER_PRESETS,
  parseVlmDriftPayload,
  parseVlmPayload,
  runByokDriftAudit,
  runByokPreFlightAudit,
  vlmPayloadToIssues,
} from "./l3-vlm";
export type {
  ByokProviderPreset,
  VlmAuditPayload,
  VlmDriftDiffResult,
  VlmPackagingTextError,
  VlmUnincludedProp,
} from "./l3-vlm";

export { parseImageMetadata } from "./l2-metadata/parse";
export type { ParsedImageMetadata } from "./l2-metadata/parse";
export {
  ascii,
  be16,
  be32,
  detectFormat,
  formatBytes,
  formatLabel,
  le16,
  le32,
  percent,
  readDimensions,
} from "./l2-metadata/image-bytes";
export {
  buildXmpPacket,
  createReceiptFileName,
  injectDisclosureMetadata,
  receiptAuditSnapshot,
  sha256Hex,
} from "./l2-metadata/xmp";
export type {
  InjectDisclosureInput,
  InjectDisclosureResult,
} from "./l2-metadata/xmp";

export {
  PLATFORM_ORDER,
  RULE_SETS,
  getPlatformLabel,
  getRulesFor,
} from "./rules";
export {
  computeOverallStatus,
  computeScore,
  evaluateRules,
  rulePolicy,
} from "./report/evaluate";
export type { EvaluationResult, RuleContext } from "./report/evaluate";
export { lintImage } from "./report/lint";
