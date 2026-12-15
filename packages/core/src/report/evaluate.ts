import type {
  AuditIssue,
  CheckKind,
  ImageFormat,
  PixelMetrics,
  PlatformId,
  RuleDefinition,
  Severity,
  SlotType,
} from "../types";
import { getRulesFor, RULE_SETS } from "../rules";
import { formatBytes, percent } from "../l2-metadata/image-bytes";

export interface RuleContext {
  platform: PlatformId;
  rule: RuleDefinition;
  metrics: PixelMetrics;
  fileName?: string;
  width: number;
  height: number;
  fileSizeBytes: number;
  format: ImageFormat;
  colorSpace: string;
  hasAlpha: boolean;
  frameCount: number;
  hasAiDisclosure?: boolean;
  slot: SlotType;
  batchCount?: number;
}

function numberParam(rule: RuleDefinition, key: string): number | undefined {
  const value = rule.params[key];
  return typeof value === "number" ? value : undefined;
}

function stringParam(rule: RuleDefinition, key: string): string | undefined {
  const value = rule.params[key];
  return typeof value === "string" ? value : undefined;
}

function stringArrayParam(rule: RuleDefinition, key: string): string[] {
  const value = rule.params[key];
  return Array.isArray(value) ? value.map(String) : [];
}

function integer(value: number): string {
  return value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

function fixActionFor(rule: RuleDefinition): AuditIssue["fixAction"] {
  if (rule.fixAction) return rule.fixAction;
  if (rule.severity !== "error") return undefined;
  const repairable: CheckKind[] = [
    "pure_white_bg",
    "subject_fill",
    "edge_touch",
    "cutout_halo",
    "resolution",
    "file_size",
    "set_completeness",
  ];
  if (!repairable.includes(rule.check)) return undefined;
  return { type: "commercial_autofix_cta", label: "Auto-Fix with AI" };
}

function baseIssue(
  context: RuleContext,
  message: string,
  overrides: Partial<AuditIssue> = {},
): AuditIssue {
  const { rule, platform, metrics } = context;
  const issue: AuditIssue = {
    ruleId: rule.id,
    platform,
    layer: rule.layer,
    severity: rule.severity,
    title: rule.title,
    message,
    overlayType: rule.overlay,
    fixAction: fixActionFor(rule),
    requiresHumanCheck: rule.requiresHumanCheck,
  };

  if (
    metrics.subjectBoundingBox &&
    (rule.overlay === "bbox_fill" || rule.overlay === "region_box")
  ) {
    issue.boundingBox = metrics.subjectBoundingBox.box;
  }

  return { ...issue, ...overrides };
}

function resolutionIssue(context: RuleContext): AuditIssue | null {
  const { rule, width, height } = context;
  const errorBelow = numberParam(rule, "errorBelow");
  const warningBelow = numberParam(rule, "warningBelow");
  const infoBelow = numberParam(rule, "infoBelow");
  const shortestSide = Math.min(width, height);

  if (!Number.isFinite(shortestSide) || shortestSide <= 0) return null;

  let severity: Severity | null = null;
  let threshold: number | null = null;

  if (errorBelow && shortestSide < errorBelow) {
    severity = "error";
    threshold = errorBelow;
  } else if (warningBelow && shortestSide < warningBelow) {
    severity = "warning";
    threshold = warningBelow;
  } else if (infoBelow && shortestSide < infoBelow) {
    severity = "info";
    threshold = infoBelow;
  }

  if (!severity || !threshold) return null;

  const deadline = stringParam(rule, "deadline");
  const qualifier = severity === "info" ? "recommended" : "minimum";
  let message = `Image is ${width} × ${height} px. The ${qualifier} for this listing is ${threshold} px on the shortest side.`;
  if (deadline) {
    message += ` This becomes a hard requirement on ${deadline}.`;
  }

  return baseIssue(context, message, {
    severity,
    measuredValue: `${width}×${height}`,
    expectedValue: `≥ ${threshold} px`,
    fixAction:
      severity === "error"
        ? { type: "commercial_autofix_cta", label: "Auto-Fix with AI" }
        : undefined,
  });
}

function pureWhiteIssue(context: RuleContext): AuditIssue | null {
  const { rule, metrics } = context;
  const maxRatio = numberParam(rule, "maxNonWhiteRatio") ?? 0.005;

  if (metrics.backgroundPixelCount === 0) {
    return baseIssue(
      context,
      "No connected pure-white background was found from the image corners. The machine reader will treat this as a non-white background.",
      {
        measuredValue: "no background region",
        expectedValue: "RGB(255,255,255)",
      },
    );
  }

  if (metrics.nonPureWhiteBgRatio <= maxRatio) return null;

  const deviation =
    metrics.meanBackgroundDeviation > 0
      ? ` Average deviation is ${metrics.meanBackgroundDeviation.toFixed(1)} levels off white.`
      : "";

  return baseIssue(
    context,
    `${percent(metrics.nonPureWhiteBgRatio)} of the background is not RGB(255,255,255) (${integer(metrics.nonWhiteBackgroundPixels)} of ${integer(metrics.backgroundPixelCount)} px), above the ${percent(maxRatio)} limit.${deviation}`,
    {
      measuredValue: percent(metrics.nonPureWhiteBgRatio, 2),
      expectedValue: `≤ ${percent(maxRatio)} non-white`,
    },
  );
}

function subjectFillIssue(context: RuleContext): AuditIssue | null {
  const { rule, metrics } = context;
  const minRatio = numberParam(rule, "minLongestSideRatio") ?? 0.85;

  if (!metrics.subjectBoundingBox) {
    return baseIssue(
      context,
      "No foreground subject was detected. The background fill covered the entire frame, which usually means the photo has no isolated product.",
      { measuredValue: "0%", expectedValue: `≥ ${percent(minRatio, 0)}` },
    );
  }

  if (metrics.subjectFillRatio >= minRatio) return null;

  return baseIssue(
    context,
    `The subject spans ${percent(metrics.subjectFillRatio)} of the frame; the target is at least ${percent(minRatio, 0)}.`,
    {
      measuredValue: percent(metrics.subjectFillRatio),
      expectedValue: `≥ ${percent(minRatio, 0)}`,
    },
  );
}

function edgeTouchIssue(context: RuleContext): AuditIssue | null {
  const { rule, metrics } = context;
  const bandPx = numberParam(rule, "bandPx");
  const bandRatio = numberParam(rule, "bandRatio");

  if (bandPx) {
    if (metrics.edgeTouchPixels === 0) return null;
    const count = metrics.edgeTouchPixels;
    return baseIssue(
      context,
      `${integer(count)} non-white ${count === 1 ? "pixel sits" : "pixels sit"} on the outer 1px frame. Any shadow touching the frame reads as a cropped product.`,
      {
        measuredValue: `${integer(count)} px`,
        expectedValue: "0 px",
      },
    );
  }

  if (bandRatio) {
    if (metrics.edgeBandPixels === 0) return null;
    const count = metrics.edgeBandPixels;
    return baseIssue(
      context,
      `${integer(count)} non-white ${count === 1 ? "pixel falls" : "pixels fall"} inside the ${percent(bandRatio, 1)} safe margin (${percent(metrics.edgeBandRatio)} of the band). The margin must stay pure white.`,
      {
        measuredValue: percent(metrics.edgeBandRatio),
        expectedValue: "0 non-white px",
      },
    );
  }

  return null;
}

function cutoutHaloIssue(context: RuleContext): AuditIssue | null {
  const { rule, metrics } = context;
  const maxRatio = numberParam(rule, "maxRatio") ?? 0.08;
  if (metrics.haloPixelRatio <= maxRatio) return null;

  return baseIssue(
    context,
    `${percent(metrics.haloPixelRatio)} of the inner cutout edge is low-saturation grey (RGB 200-253). This reads as a halo or colour fringe after background removal.`,
    {
      measuredValue: percent(metrics.haloPixelRatio),
      expectedValue: `≤ ${percent(maxRatio)}`,
    },
  );
}

function fileSizeIssue(context: RuleContext): AuditIssue | null {
  const { rule, fileSizeBytes, width, height } = context;
  const maxBytes = numberParam(rule, "maxBytes");
  const maxMegapixels = numberParam(rule, "maxMegapixels");
  const megapixels = (width * height) / 1_000_000;

  const tooLarge = maxBytes ? fileSizeBytes > maxBytes : false;
  const tooManyPixels = maxMegapixels ? megapixels > maxMegapixels : false;
  if (!tooLarge && !tooManyPixels) return null;

  const parts: string[] = [];
  if (tooLarge && maxBytes) {
    parts.push(`File is ${formatBytes(fileSizeBytes)}, above the ${formatBytes(maxBytes)} limit.`);
  }
  if (tooManyPixels && maxMegapixels) {
    parts.push(`Image is ${megapixels.toFixed(1)} MP, above the ${maxMegapixels} MP limit.`);
  }

  return baseIssue(context, parts.join(" "), {
    measuredValue: [formatBytes(fileSizeBytes), `${megapixels.toFixed(1)} MP`].join(" · "),
    expectedValue: [
      maxBytes ? `≤ ${formatBytes(maxBytes)}` : null,
      maxMegapixels ? `≤ ${maxMegapixels} MP` : null,
    ]
      .filter(Boolean)
      .join(" · "),
  });
}

function fileFormatIssue(context: RuleContext): AuditIssue | null {
  const { rule, hasAlpha, format, frameCount } = context;
  const disallowTransparency = rule.params.disallowTransparency === true;
  const disallowAnimated = rule.params.disallowAnimated === true;

  const issues: string[] = [];
  if (disallowTransparency && hasAlpha) {
    issues.push(`The file has a transparent channel (${format.toUpperCase()}).`);
  }
  if (disallowAnimated && format === "gif" && frameCount > 1) {
    issues.push("The file is an animated GIF.");
  }
  if (issues.length === 0) return null;

  return baseIssue(context, `${issues.join(" ")} Etsy accepts flat JPEG, PNG or static GIF photos.`, {
    measuredValue: `${format.toUpperCase()}${hasAlpha ? " · alpha" : ""}${frameCount > 1 ? " · animated" : ""}`,
    expectedValue: "flattened JPEG or PNG",
  });
}

function colorSpaceIssue(context: RuleContext): AuditIssue | null {
  const { rule, colorSpace } = context;
  const disallowed = stringArrayParam(rule, "disallow");
  if (!disallowed.includes(colorSpace)) return null;

  return baseIssue(
    context,
    `The embedded profile is ${colorSpace}. Browsers and marketplaces expect sRGB, so colours will shift after upload.`,
    {
      measuredValue: colorSpace,
      expectedValue: "sRGB",
    },
  );
}

function aspectRatioIssue(context: RuleContext): AuditIssue | null {
  const { rule, width, height } = context;
  const target = numberParam(rule, "targetRatio") ?? 1;
  const tolerance = numberParam(rule, "tolerance") ?? 0.02;
  if (height === 0) return null;

  const ratio = width / height;
  if (Math.abs(ratio - target) <= tolerance) return null;

  return baseIssue(
    context,
    `Image is ${ratio.toFixed(2)}:1. Main images should be ${target}:1.`,
    {
      measuredValue: `${ratio.toFixed(2)}:1`,
      expectedValue: `${target}:1`,
    },
  );
}

function setCompletenessIssue(context: RuleContext): AuditIssue | null {
  const { rule, batchCount } = context;
  if (batchCount === undefined) return null;
  const minImages = numberParam(rule, "minImages") ?? 5;
  if (batchCount >= minImages) return null;

  return baseIssue(
    context,
    `Only ${batchCount} ${batchCount === 1 ? "image is" : "images are"} loaded for this SKU. TikTok Shop needs at least ${minImages} images to stay out of the Fair traffic tier.`,
    {
      measuredValue: `${batchCount} ${batchCount === 1 ? "image" : "images"}`,
      expectedValue: `≥ ${minImages} images`,
    },
  );
}

function filenameConventionIssue(context: RuleContext): AuditIssue | null {
  const { rule, fileName, batchCount } = context;
  // Only enforce bulk naming conventions when evaluating a multi-image SKU batch.
  if (!fileName || batchCount === undefined || batchCount < 2) return null;
  const patternStr = stringParam(rule, "pattern");
  if (!patternStr) return null;
  const regex = new RegExp(patternStr, "i");
  if (regex.test(fileName)) return null;

  return baseIssue(
    context,
    `File "${fileName}" does not match Amazon bulk naming (e.g. ASIN.MAIN.jpg or ASIN.PT01.jpg). Standardized names prevent flatfile upload mismatches.`,
    {
      measuredValue: fileName,
      expectedValue: "ASIN.MAIN.jpg",
    },
  );
}

function uneditedPhotoReminderIssue(context: RuleContext): AuditIssue | null {
  const { hasAiDisclosure } = context;
  if (!hasAiDisclosure) return null;

  return baseIssue(
    context,
    "AI disclosure metadata was detected on this image. Etsy guidelines expect listings to retain at least one unedited real photograph of the physical item.",
    {
      measuredValue: "AI metadata present",
      expectedValue: "≥ 1 unedited real photo",
      requiresHumanCheck: true,
    },
  );
}

function runRule(context: RuleContext): AuditIssue | null {
  switch (context.rule.check) {
    case "pure_white_bg":
      return pureWhiteIssue(context);
    case "subject_fill":
      return subjectFillIssue(context);
    case "edge_touch":
      return edgeTouchIssue(context);
    case "cutout_halo":
      return cutoutHaloIssue(context);
    case "resolution":
      return resolutionIssue(context);
    case "file_size":
      return fileSizeIssue(context);
    case "file_format":
      return fileFormatIssue(context);
    case "color_space":
      return colorSpaceIssue(context);
    case "aspect_ratio":
      return aspectRatioIssue(context);
    case "set_completeness":
      return setCompletenessIssue(context);
    case "filename_convention":
      return filenameConventionIssue(context);
    case "unedited_photo_reminder":
      return uneditedPhotoReminderIssue(context);
    default:
      return null;
  }
}

const SEVERITY_ORDER: Record<Severity, number> = {
  error: 0,
  warning: 1,
  info: 2,
  pass: 3,
};

export interface EvaluationResult {
  issues: AuditIssue[];
  evaluatedRules: number;
}

export function evaluateRules(
  context: Omit<RuleContext, "rule" | "platform">,
  platforms: PlatformId[],
  slot: SlotType,
): EvaluationResult {
  const pairs = getRulesFor(platforms, slot);
  const issues: AuditIssue[] = [];

  for (const { platform, rule } of pairs) {
    const issue = runRule({ ...context, platform, rule, slot });
    if (issue) issues.push(issue);
  }

  issues.sort((a, b) => {
    const severity = SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity];
    if (severity !== 0) return severity;
    if (a.platform !== b.platform) {
      return platforms.indexOf(a.platform) - platforms.indexOf(b.platform);
    }
    return 0;
  });

  return { issues, evaluatedRules: pairs.length };
}

export function computeScore(issues: AuditIssue[]): number {
  let score = 100;
  for (const issue of issues) {
    if (issue.severity === "error") score -= 18;
    else if (issue.severity === "warning") score -= 6;
    else if (issue.severity === "info") score -= 1;
  }
  return Math.max(0, Math.min(100, score));
}

export function computeOverallStatus(
  issues: AuditIssue[],
): "pass" | "warning" | "high_risk_suppression" {
  if (issues.some((issue) => issue.severity === "error")) {
    return "high_risk_suppression";
  }
  if (issues.some((issue) => issue.severity === "warning")) return "warning";
  return "pass";
}

export function rulePolicy(platform: PlatformId, ruleId: string): string | undefined {
  return RULE_SETS[platform]?.rules.find((rule) => rule.id === ruleId)?.policy;
}
