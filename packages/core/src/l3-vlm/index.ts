import type { AuditIssue, BYOKConfig, PlatformId, SlotType } from "../types";

export interface VlmUnincludedProp {
  item: string;
  confidence: number;
}

export interface VlmPackagingTextError {
  original: string;
  generated: string;
  severity: "error" | "warning";
}

export interface VlmDriftDiffResult {
  packaging_text_errors: VlmPackagingTextError[];
  logo_distortion_detected: boolean;
  logo_notes?: string;
  hallucinated_or_missing_parts: string[];
}

export interface VlmAuditPayload {
  has_promotional_text: boolean;
  detected_texts: string[];
  has_watermark_or_badge: boolean;
  has_photorealistic_person_or_hand: boolean;
  has_mannequin_or_hanger: boolean;
  is_collage: boolean;
  suspected_unincluded_props: VlmUnincludedProp[];
  drift_diff?: VlmDriftDiffResult;
}

export interface ByokProviderPreset {
  provider: BYOKConfig["provider"];
  label: string;
  baseUrl: string;
  defaultModel: string;
  requiresKey: boolean;
}

export const BYOK_PROVIDER_PRESETS: Record<BYOKConfig["provider"], ByokProviderPreset> = {
  openai: {
    provider: "openai",
    label: "OpenAI",
    baseUrl: "https://api.openai.com/v1",
    defaultModel: "gpt-4o-mini",
    requiresKey: true,
  },
  gemini: {
    provider: "gemini",
    label: "Google Gemini",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
    defaultModel: "gemini-2.5-flash-lite",
    requiresKey: true,
  },
  deepseek: {
    provider: "deepseek",
    label: "DeepSeek",
    baseUrl: "https://api.deepseek.com/v1",
    defaultModel: "deepseek-chat",
    requiresKey: true,
  },
  openrouter: {
    provider: "openrouter",
    label: "OpenRouter",
    baseUrl: "https://openrouter.ai/api/v1",
    defaultModel: "google/gemini-2.5-flash-lite",
    requiresKey: true,
  },
  ollama: {
    provider: "ollama",
    label: "Ollama (Local)",
    baseUrl: "http://localhost:11434/v1",
    defaultModel: "llama3.2-vision",
    requiresKey: false,
  },
  custom: {
    provider: "custom",
    label: "Custom OpenAI-Compatible",
    baseUrl: "",
    defaultModel: "",
    requiresKey: true,
  },
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asBool(value: unknown): boolean {
  return value === true;
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string" && item.trim().length > 0);
}

function extractJsonObject(raw: string): unknown {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced?.[1]?.trim() ?? trimmed;
  try {
    return JSON.parse(candidate);
  } catch {
    const start = candidate.indexOf("{");
    const end = candidate.lastIndexOf("}");
    if (start >= 0 && end > start) {
      return JSON.parse(candidate.slice(start, end + 1));
    }
    throw new Error("Model did not return valid JSON.");
  }
}

export function parseVlmPayload(rawText: string): VlmAuditPayload {
  const parsed = extractJsonObject(rawText);
  if (!isRecord(parsed)) {
    throw new Error("Expected a JSON object from the vision model.");
  }

  const rawProps = Array.isArray(parsed.suspected_unincluded_props)
    ? parsed.suspected_unincluded_props
    : [];
  const props: VlmUnincludedProp[] = [];
  for (const item of rawProps) {
    if (isRecord(item) && typeof item.item === "string" && item.item.trim().length > 0) {
      const confidence =
        typeof item.confidence === "number" && Number.isFinite(item.confidence)
          ? Math.max(0, Math.min(1, item.confidence))
          : 0.7;
      props.push({ item: item.item.trim(), confidence });
    }
  }

  let driftDiff: VlmDriftDiffResult | undefined;
  if (isRecord(parsed.drift_diff)) {
    const rawErrors = Array.isArray(parsed.drift_diff.packaging_text_errors)
      ? parsed.drift_diff.packaging_text_errors
      : [];
    const textErrors: VlmPackagingTextError[] = [];
    for (const err of rawErrors) {
      if (
        isRecord(err) &&
        typeof err.original === "string" &&
        typeof err.generated === "string"
      ) {
        textErrors.push({
          original: err.original,
          generated: err.generated,
          severity: err.severity === "warning" ? "warning" : "error",
        });
      }
    }
    driftDiff = {
      packaging_text_errors: textErrors,
      logo_distortion_detected: asBool(parsed.drift_diff.logo_distortion_detected),
      logo_notes:
        typeof parsed.drift_diff.logo_notes === "string"
          ? parsed.drift_diff.logo_notes
          : undefined,
      hallucinated_or_missing_parts: asStringArray(
        parsed.drift_diff.hallucinated_or_missing_parts,
      ),
    };
  }

  return {
    has_promotional_text: asBool(parsed.has_promotional_text),
    detected_texts: asStringArray(parsed.detected_texts),
    has_watermark_or_badge: asBool(parsed.has_watermark_or_badge),
    has_photorealistic_person_or_hand: asBool(parsed.has_photorealistic_person_or_hand),
    has_mannequin_or_hanger: asBool(parsed.has_mannequin_or_hanger),
    is_collage: asBool(parsed.is_collage),
    suspected_unincluded_props: props,
    drift_diff: driftDiff,
  };
}

export function parseVlmDriftPayload(rawText: string): VlmDriftDiffResult {
  const parsed = extractJsonObject(rawText);
  if (!isRecord(parsed)) {
    throw new Error("Expected a JSON object from the vision model.");
  }
  const source = isRecord(parsed.drift_diff) ? parsed.drift_diff : parsed;
  const rawErrors = Array.isArray(source.packaging_text_errors)
    ? source.packaging_text_errors
    : [];
  const textErrors: VlmPackagingTextError[] = [];
  for (const err of rawErrors) {
    if (
      isRecord(err) &&
      typeof err.original === "string" &&
      typeof err.generated === "string"
    ) {
      textErrors.push({
        original: err.original,
        generated: err.generated,
        severity: err.severity === "warning" ? "warning" : "error",
      });
    }
  }
  return {
    packaging_text_errors: textErrors,
    logo_distortion_detected: asBool(source.logo_distortion_detected),
    logo_notes: typeof source.logo_notes === "string" ? source.logo_notes : undefined,
    hallucinated_or_missing_parts: asStringArray(source.hallucinated_or_missing_parts),
  };
}

export function vlmPayloadToIssues(
  payload: VlmAuditPayload,
  platforms: PlatformId[],
  slot: SlotType,
  hasAmazonSyntheticXmp: boolean,
): AuditIssue[] {
  const issues: AuditIssue[] = [];
  const primaryPlatform: PlatformId = platforms[0] ?? "amazon";

  if (payload.has_promotional_text || payload.detected_texts.length > 0) {
    const textPreview = payload.detected_texts.slice(0, 4).join(", ");
    const affectsAllSlots = platforms.includes("tiktok_shop");
    if (slot === "main" || affectsAllSlots) {
      const targetPlatform: PlatformId = platforms.includes("tiktok_shop")
        ? "tiktok_shop"
        : platforms.includes("amazon")
          ? "amazon"
          : platforms.includes("gmc")
            ? "gmc"
            : primaryPlatform;

      issues.push({
        ruleId: "vlm_promotional_text",
        platform: targetPlatform,
        layer: "L3_BYOK_VLM",
        severity: "error",
        title: "Promotional text or overlay detected",
        message: textPreview
          ? `Detected overlay text (${textPreview}). Amazon main images, GMC, and TikTok Shop forbid promotional text overlays.`
          : "Detected promotional text or callout overlay that violates marketplace image policies.",
        measuredValue: textPreview || "Text overlay",
        expectedValue: "No overlay text",
        fixAction: { type: "commercial_autofix_cta", label: "Auto-Fix with AI" },
      });
    }
  }

  if (payload.has_watermark_or_badge) {
    issues.push({
      ruleId: "vlm_watermark_badge",
      platform: primaryPlatform,
      layer: "L3_BYOK_VLM",
      severity: "error",
      title: "Watermark or unauthorized badge",
      message:
        "Detected a watermark, seller badge, or seal overlay. Marketplaces suppress listings with watermarks or unauthorized trust badges.",
      measuredValue: "Detected",
      expectedValue: "None",
      fixAction: { type: "commercial_autofix_cta", label: "Auto-Fix with AI" },
    });
  }

  if (payload.has_mannequin_or_hanger && slot === "main") {
    issues.push({
      ruleId: "vlm_mannequin_hanger",
      platform: platforms.includes("amazon") ? "amazon" : primaryPlatform,
      layer: "L3_BYOK_VLM",
      severity: "error",
      title: "Mannequin or hanger detected",
      message:
        "Visible mannequins or hangers violate Amazon apparel main-image guidelines.",
      measuredValue: "Visible",
      expectedValue: "Ghost mannequin or flat lay",
    });
  }

  if (payload.is_collage && slot === "main") {
    issues.push({
      ruleId: "vlm_collage",
      platform: primaryPlatform,
      layer: "L3_BYOK_VLM",
      severity: "error",
      title: "Multi-panel collage detected",
      message:
        "Main product images must show a single view of the item, not a split-screen or collage.",
      measuredValue: "Collage",
      expectedValue: "Single composition",
    });
  }

  if (payload.has_photorealistic_person_or_hand && !hasAmazonSyntheticXmp) {
    issues.push({
      ruleId: "vlm_synthetic_person_xmp",
      platform: platforms.includes("amazon") ? "amazon" : primaryPlatform,
      layer: "L3_BYOK_VLM",
      severity: "warning",
      title: "Person or hand detected without AI disclosure",
      message:
        "A photorealistic person or hand appears in the image, and no Amazon contains-synthetic-performer XMP tag was found. If AI-generated, write the disclosure locally.",
      measuredValue: "Missing XMP",
      expectedValue: "contains-synthetic-performer",
      fixAction: { type: "local_metadata_inject", label: "Fix metadata" },
    });
  }

  for (const prop of payload.suspected_unincluded_props) {
    issues.push({
      ruleId: `vlm_unincluded_prop_${prop.item.toLowerCase().replace(/[^a-z0-9]+/g, "_").slice(0, 24)}`,
      platform: primaryPlatform,
      layer: "L3_BYOK_VLM",
      severity: "warning",
      title: `Confirm prop: ${prop.item}`,
      message: `Possible non-included decorative prop ("${prop.item}", confidence ${Math.round(prop.confidence * 100)}%). Confirm this item is included in the SKU or remove it.`,
      measuredValue: `${Math.round(prop.confidence * 100)}% conf`,
      expectedValue: "Human verification",
      requiresHumanCheck: true,
    });
  }

  return issues;
}

const PREFLIGHT_SYSTEM_PROMPT = `You are a strict e-commerce product image compliance auditor for Amazon, TikTok Shop, Walmart, Google Merchant Center (GMC), and Etsy.
Inspect the product image and return ONLY a valid JSON object matching this exact schema (no markdown, no explanation):
{
  "has_promotional_text": boolean,
  "detected_texts": string[],
  "has_watermark_or_badge": boolean,
  "has_photorealistic_person_or_hand": boolean,
  "has_mannequin_or_hanger": boolean,
  "is_collage": boolean,
  "suspected_unincluded_props": [{ "item": string, "confidence": number }]
}
Rules:
- Only count overlay/promotional/callout text in has_promotional_text and detected_texts; ignore text physically printed on the product's own label/packaging.
- confidence must be between 0 and 1.
- Keep detected_texts concise.`;

const DRIFT_SYSTEM_PROMPT = `You are a forensic e-commerce visual QA auditor comparing an ORIGINAL real product photo (Image 1) against an AI-GENERATED product photo (Image 2).
Identify packaging text typos/garbled letters/wrong capacities, logo distortion, and hallucinated or missing parts/accessories.
Return ONLY a valid JSON object matching this exact schema (no markdown, no explanation):
{
  "packaging_text_errors": [{ "original": string, "generated": string, "severity": "error" | "warning" }],
  "logo_distortion_detected": boolean,
  "logo_notes": string,
  "hallucinated_or_missing_parts": string[]
}`;

async function callOpenAiCompatibleChat(
  config: BYOKConfig,
  messages: unknown[],
  fetchImpl: typeof fetch = fetch,
): Promise<string> {
  const baseUrl = config.baseUrl.trim().replace(/\/+$/, "");
  if (!baseUrl) {
    throw new Error("BYOK Base URL is required.");
  }
  if (!config.model.trim()) {
    throw new Error("BYOK model name is required.");
  }
  const preset = BYOK_PROVIDER_PRESETS[config.provider];
  if (preset.requiresKey && !config.apiKey.trim()) {
    throw new Error(`API key is required for ${preset.label}.`);
  }

  const endpoint = `${baseUrl}/chat/completions`;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (config.apiKey.trim()) {
    headers.Authorization = `Bearer ${config.apiKey.trim()}`;
  }

  const body: Record<string, unknown> = {
    model: config.model.trim(),
    temperature: 0,
    messages,
  };

  if (config.provider === "openai" || config.provider === "gemini" || config.provider === "openrouter") {
    body.response_format = { type: "json_object" };
  }

  const response = await fetchImpl(endpoint, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    throw new Error(`VLM request failed (${response.status}): ${errText.slice(0, 240) || response.statusText}`);
  }

  const json = (await response.json()) as unknown;
  if (!isRecord(json) || !Array.isArray(json.choices) || json.choices.length === 0) {
    throw new Error("Unexpected response format from VLM endpoint.");
  }
  const first = json.choices[0];
  if (!isRecord(first) || !isRecord(first.message) || typeof first.message.content !== "string") {
    throw new Error("VLM response did not include text content.");
  }
  return first.message.content;
}

export async function runByokPreFlightAudit(
  config: BYOKConfig,
  imageDataUrl: string,
  platforms: PlatformId[],
  slot: SlotType,
  hasAmazonSyntheticXmp: boolean,
  fetchImpl: typeof fetch = fetch,
): Promise<{ payload: VlmAuditPayload; issues: AuditIssue[] }> {
  const content = await callOpenAiCompatibleChat(
    config,
    [
      { role: "system", content: PREFLIGHT_SYSTEM_PROMPT },
      {
        role: "user",
        content: [
          {
            type: "text",
            text: `Audit this ${slot} product image for platforms: ${platforms.join(", ")}.`,
          },
          {
            type: "image_url",
            image_url: { url: imageDataUrl },
          },
        ],
      },
    ],
    fetchImpl,
  );

  const payload = parseVlmPayload(content);
  const issues = vlmPayloadToIssues(payload, platforms, slot, hasAmazonSyntheticXmp);
  return { payload, issues };
}

export async function runByokDriftAudit(
  config: BYOKConfig,
  originalDataUrl: string,
  generatedDataUrl: string,
  fetchImpl: typeof fetch = fetch,
): Promise<VlmDriftDiffResult> {
  const content = await callOpenAiCompatibleChat(
    config,
    [
      { role: "system", content: DRIFT_SYSTEM_PROMPT },
      {
        role: "user",
        content: [
          {
            type: "text",
            text: "Compare Image 1 (Original Real Photo) and Image 2 (AI-Generated Photo). Return JSON drift diff.",
          },
          {
            type: "image_url",
            image_url: { url: originalDataUrl },
          },
          {
            type: "image_url",
            image_url: { url: generatedDataUrl },
          },
        ],
      },
    ],
    fetchImpl,
  );

  return parseVlmDriftPayload(content);
}
