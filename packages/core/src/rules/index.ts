import type {
  CheckKind,
  PlatformId,
  PlatformRuleSet,
  RuleDefinition,
  Severity,
  SlotType,
} from "../types";

import amazonRaw from "../../../../rules/amazon.json";
import tiktokRaw from "../../../../rules/tiktok-shop.json";
import walmartRaw from "../../../../rules/walmart.json";
import gmcRaw from "../../../../rules/gmc.json";
import etsyRaw from "../../../../rules/etsy.json";

const VALID_CHECKS: CheckKind[] = [
  "pure_white_bg",
  "subject_fill",
  "edge_touch",
  "cutout_halo",
  "resolution",
  "file_size",
  "file_format",
  "color_space",
  "aspect_ratio",
  "set_completeness",
  "filename_convention",
  "unedited_photo_reminder",
];

const VALID_SEVERITIES: Severity[] = ["error", "warning", "info", "pass"];
const VALID_SLOTS: SlotType[] = ["main", "secondary"];

/**
 * Rules are data, not code. This validator keeps community PRs honest: a typo in
 * a check id fails loudly at module load instead of silently skipping a rule.
 */
function defineRuleSet(raw: unknown): PlatformRuleSet {
  const candidate = raw as PlatformRuleSet;
  if (!candidate.platform || !Array.isArray(candidate.rules)) {
    throw new Error("Invalid rule set: missing platform or rules");
  }

  const seen = new Set<string>();
  for (const rule of candidate.rules as RuleDefinition[]) {
    if (seen.has(rule.id)) {
      throw new Error(`Duplicate rule id ${rule.id} in ${candidate.platform}`);
    }
    seen.add(rule.id);
    if (!VALID_CHECKS.includes(rule.check)) {
      throw new Error(`Unknown check "${rule.check}" in ${candidate.platform}/${rule.id}`);
    }
    if (!VALID_SEVERITIES.includes(rule.severity)) {
      throw new Error(`Unknown severity "${rule.severity}" in ${candidate.platform}/${rule.id}`);
    }
    for (const slot of rule.slots) {
      if (!VALID_SLOTS.includes(slot)) {
        throw new Error(`Unknown slot "${slot}" in ${candidate.platform}/${rule.id}`);
      }
    }
  }
  return candidate;
}

export const RULE_SETS: Record<PlatformId, PlatformRuleSet> = {
  amazon: defineRuleSet(amazonRaw),
  tiktok_shop: defineRuleSet(tiktokRaw),
  walmart: defineRuleSet(walmartRaw),
  gmc: defineRuleSet(gmcRaw),
  etsy: defineRuleSet(etsyRaw),
};

export const PLATFORM_ORDER: PlatformId[] = [
  "amazon",
  "tiktok_shop",
  "walmart",
  "gmc",
  "etsy",
];

export function getPlatformLabel(platform: PlatformId): string {
  return RULE_SETS[platform].label;
}

export function getRulesFor(
  platforms: PlatformId[],
  slot: SlotType,
): Array<{ platform: PlatformId; rule: RuleDefinition }> {
  const result: Array<{ platform: PlatformId; rule: RuleDefinition }> = [];
  for (const platform of platforms) {
    const set = RULE_SETS[platform];
    if (!set) continue;
    for (const rule of set.rules) {
      if (rule.slots.length === 0 || rule.slots.includes(slot)) {
        result.push({ platform, rule });
      }
    }
  }
  return result;
}
