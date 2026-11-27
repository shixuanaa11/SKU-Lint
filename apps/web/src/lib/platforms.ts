import type { PlatformId } from "@skulint/core";

export interface PlatformMeta {
  label: string;
  short: string;
  slot: string;
  sourceUrl: string;
  sourceDomain: string;
}

export const PLATFORM_META: Record<PlatformId, PlatformMeta> = {
  amazon: {
    label: "Amazon",
    short: "AMZ",
    slot: "Main image",
    sourceUrl: "https://sellercentral.amazon.com/help/hub/reference/external/G1881?locale=en-US",
    sourceDomain: "sellercentral.amazon.com",
  },
  tiktok_shop: {
    label: "TikTok Shop",
    short: "TTS",
    slot: "Main image",
    sourceUrl: "https://seller-us.tiktok.com/university/essay?knowledge_id=481891871868714&lang=en",
    sourceDomain: "seller-us.tiktok.com",
  },
  walmart: {
    label: "Walmart",
    short: "WMT",
    slot: "Silo image",
    sourceUrl: "https://marketplacelearn.walmart.com/ca/guides/product-content-page-image-guidelines-requirements",
    sourceDomain: "marketplacelearn.walmart.com",
  },
  gmc: {
    label: "Google Merchant",
    short: "GMC",
    slot: "Primary image",
    sourceUrl: "https://support.google.com/merchants/answer/6324350?hl=en",
    sourceDomain: "support.google.com",
  },
  etsy: {
    label: "Etsy",
    short: "ETSY",
    slot: "Listing photo",
    sourceUrl: "https://www.etsy.com/legal/policy/listing-image-requirements/253962679005",
    sourceDomain: "etsy.com",
  },
};

export const DEFAULT_PLATFORMS: PlatformId[] = [
  "amazon",
  "tiktok_shop",
  "gmc",
];
