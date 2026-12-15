import type {
  ImageAuditReport,
  LintImageInput,
  LintImageResult,
  PlatformId,
  PlatformSummary,
} from "../types";
import { analyzePixels } from "../l1-pixel/analyze";
import {
  computeOverallStatus,
  computeScore,
  evaluateRules,
} from "./evaluate";
import { getRulesFor, RULE_SETS } from "../rules";

/**
 * Runs the full local pipeline for one image: L1 pixel analysis, rule
 * evaluation and report assembly. Metadata has already been parsed because the
 * browser needs the raw bytes before decoding.
 */
export function lintImage(input: LintImageInput): LintImageResult {
  const startedAt =
    typeof performance !== "undefined" ? performance.now() : Date.now();

  const { metrics, heatmap } = analyzePixels(input.pixels);
  const width = input.imageWidth || input.pixels.width;
  const height = input.imageHeight || input.pixels.height;

  const effectiveHasAlpha =
    metrics.hasTransparentPixels !== undefined
      ? metrics.hasTransparentPixels
      : input.metadata.hasAlpha;

  const { issues, evaluatedRules } = evaluateRules(
    {
      metrics,
      fileName: input.fileName,
      width,
      height,
      fileSizeBytes: input.fileSizeBytes,
      format: input.format,
      colorSpace: input.metadata.colorSpace,
      hasAlpha: effectiveHasAlpha,
      frameCount: input.metadata.frameCount,
      hasAiDisclosure:
        input.metadata.amazonSyntheticPerformer ||
        Boolean(input.metadata.iptcDigitalSourceType),
      batchCount: input.batchCount,
      slot: input.slot,
    },
    input.platforms,
    input.slot,
  );

  const uniquePlatforms = [...new Set(input.platforms)];
  const ruleVersions: Partial<Record<PlatformId, string>> = {};
  const platformSummaries: PlatformSummary[] = [];

  for (const platform of uniquePlatforms) {
    ruleVersions[platform] = RULE_SETS[platform]?.version ?? "unknown";
    const platformEvaluated = getRulesFor([platform], input.slot).length;
    const platformIssues = issues.filter((issue) => issue.platform === platform);
    const errorCount = platformIssues.filter((i) => i.severity === "error").length;
    const warningCount = platformIssues.filter((i) => i.severity === "warning").length;
    const infoCount = platformIssues.filter((i) => i.severity === "info").length;

    platformSummaries.push({
      platform,
      evaluatedRules: platformEvaluated,
      passedRules: Math.max(0, platformEvaluated - platformIssues.length),
      errorCount,
      warningCount,
      infoCount,
      status: computeOverallStatus(platformIssues),
    });
  }

  const finishedAt =
    typeof performance !== "undefined" ? performance.now() : Date.now();

  const report: ImageAuditReport = {
    fileName: input.fileName,
    sha256: input.sha256,
    dimensions: {
      width,
      height,
      fileSizeBytes: input.fileSizeBytes,
      format: input.format,
      colorSpace: input.metadata.colorSpace,
    },
    score: computeScore(issues),
    overallStatus: computeOverallStatus(issues),
    issues,
    metadata: {
      hasAmazonSyntheticXmp: input.metadata.amazonSyntheticPerformer,
      iptcDigitalSourceType: input.metadata.iptcDigitalSourceType,
      xmpPresent: input.metadata.xmpPresent,
      hasIccProfile: input.metadata.hasIccProfile,
      hasAlpha: input.metadata.hasAlpha,
      frameCount: input.metadata.frameCount,
    },
    metrics: {
      nonPureWhiteBgRatio: metrics.nonPureWhiteBgRatio,
      subjectFillRatio: metrics.subjectFillRatio,
      haloPixelRatio: metrics.haloPixelRatio,
      hasPersonOrHand: false,
      edgeTouchPixels: metrics.edgeTouchPixels,
      edgeBandRatio: metrics.edgeBandRatio,
      megapixels: (width * height) / 1_000_000,
      shortestSide: Math.min(width, height),
      subjectBoundingBox: metrics.subjectBoundingBox?.box,
    },
    timestamp: new Date().toISOString(),
    platformsEvaluated: uniquePlatforms,
    platformSummaries,
    ruleVersions,
    evaluatedRules,
    passedRules: Math.max(0, evaluatedRules - issues.length),
    durationMs: Math.round((finishedAt - startedAt) * 100) / 100,
  };

  return { report, metrics, heatmap };
}
