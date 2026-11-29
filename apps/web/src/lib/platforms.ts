import type { PlatformId } from "@skulint/core";

export interface PlatformMeta {
  label: string;
  short: string;
  slot: string;
  sourceUrl: string;
  sourceDomain: string;
  brandColor: string;
  tintBg: string;
  tintBorder: string;
  badgeTextClass: string;
  cardGradient: string;
  topAccentGradient: string;
}

function makeBrandSurface(rgb: string) {
  return {
    tintBg: `rgba(${rgb}, 0.10)`,
    tintBorder: `rgba(${rgb}, 0.30)`,
    cardGradient: `radial-gradient(115% 85% at 100% 0%, rgba(${rgb}, 0.15) 0%, rgba(${rgb}, 0.05) 48%, transparent 78%)`,
    topAccentGradient: `linear-gradient(90deg, rgba(${rgb}, 0) 0%, rgba(${rgb}, 0.7) 50%, rgba(${rgb}, 0) 100%)`,
  };
}

export const PLATFORM_META: Record<PlatformId, PlatformMeta> = {
  amazon: {
    label: "Amazon",
    short: "AMZ",
    slot: "Main image",
    sourceUrl: "https://sellercentral.amazon.com/help/hub/reference/external/G1881?locale=en-US",
    sourceDomain: "sellercentral.amazon.com",
    brandColor: "#FF9900",
    badgeTextClass: "text-[#B86800] dark:text-[#FFAD33]",
    ...makeBrandSurface("255, 153, 0"),
  },
  tiktok_shop: {
    label: "TikTok Shop",
    short: "TTS",
    slot: "Main image",
    sourceUrl: "https://seller-us.tiktok.com/university/essay?knowledge_id=481891871868714&lang=en",
    sourceDomain: "seller-us.tiktok.com",
    brandColor: "#FE2C55",
    badgeTextClass: "text-[#D91B45] dark:text-[#FF5C7C]",
    ...makeBrandSurface("254, 44, 85"),
  },
  walmart: {
    label: "Walmart",
    short: "WMT",
    slot: "Silo image",
    sourceUrl: "https://marketplacelearn.walmart.com/ca/guides/product-content-page-image-guidelines-requirements",
    sourceDomain: "marketplacelearn.walmart.com",
    brandColor: "#0071DC",
    badgeTextClass: "text-[#005BB5] dark:text-[#52A8FF]",
    ...makeBrandSurface("0, 113, 220"),
  },
  gmc: {
    label: "Google Merchant",
    short: "GMC",
    slot: "Primary image",
    sourceUrl: "https://support.google.com/merchants/answer/6324350?hl=en",
    sourceDomain: "support.google.com",
    brandColor: "#4285F4",
    badgeTextClass: "text-[#1A65D6] dark:text-[#70A7FF]",
    ...makeBrandSurface("66, 133, 244"),
  },
  etsy: {
    label: "Etsy",
    short: "ETSY",
    slot: "Listing photo",
    sourceUrl: "https://www.etsy.com/legal/policy/listing-image-requirements/253962679005",
    sourceDomain: "etsy.com",
    brandColor: "#F1641E",
    badgeTextClass: "text-[#C54A0F] dark:text-[#FF8547]",
    ...makeBrandSurface("241, 100, 30"),
  },
};

export const DEFAULT_PLATFORMS: PlatformId[] = [
  "amazon",
  "tiktok_shop",
  "gmc",
];
