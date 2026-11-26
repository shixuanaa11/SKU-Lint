import type { PlatformId } from "@skulint/core";

export const PLATFORM_META: Record<
  PlatformId,
  { label: string; short: string; slot: string }
> = {
  amazon: { label: "Amazon", short: "AMZ", slot: "Main image" },
  tiktok_shop: { label: "TikTok Shop", short: "TTS", slot: "Main image" },
  walmart: { label: "Walmart", short: "WMT", slot: "Silo image" },
  gmc: { label: "Google Merchant", short: "GMC", slot: "Primary image" },
  etsy: { label: "Etsy", short: "ETSY", slot: "Listing photo" },
};

export const DEFAULT_PLATFORMS: PlatformId[] = [
  "amazon",
  "tiktok_shop",
  "gmc",
];
