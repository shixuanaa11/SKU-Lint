import { PLATFORM_ORDER, RULE_SETS, type PlatformId } from "@skulint/core";
import { PLATFORM_META } from "@/lib/platforms";

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://sku-lint.vercel.app"
).replace(/\/+$/, "");

export const SITE_NAME = "SKULint";
export const REPO_URL = "https://github.com/shixuanaa11/SKU-Lint";
export const DEFAULT_OG_IMAGE = {
  url: "/opengraph-image",
  width: 1200,
  height: 630,
  alt: "SKU-Lint | Free Open-Source E-Commerce Product Image Checker for Amazon, TikTok Shop, Walmart, GMC & Etsy",
};

export interface PlatformSeoProfile {
  platformId: PlatformId;
  slug: string;
  title: string;
  headline: string;
  description: string;
  summary: string;
  keywords: string[];
  faqs: Array<{ question: string; answer: string }>;
}

export const PLATFORM_SEO_PROFILES: Record<PlatformId, PlatformSeoProfile> = {
  amazon: {
    platformId: "amazon",
    slug: "amazon",
    title: "Amazon Main Image Requirements & White Background Checker (2026)",
    headline: "Amazon Product Image Requirements & Pre-Flight Checker",
    description:
      "Check Amazon main product images against 2026 Seller Central (G1881) rules: pure white RGB(255,255,255) background, 85% subject fill, 1px pure-white border, cutout halo detection, resolution, and sRGB color profile — 100% locally in your browser.",
    summary:
      "Amazon Seller Central requires main product images to sit on a pure white RGB(255,255,255) background, fill at least 85% of the frame, avoid touching the 1px outer frame edge, and avoid unauthorized text, watermarks, hands, or cutout halos.",
    keywords: [
      "Amazon main image requirements",
      "Amazon white background RGB 255 checker",
      "Amazon 85% product fill checker",
      "Amazon Seller Central G1881 image rules",
      "Amazon listing image compliance tool",
    ],
    faqs: [
      {
        question: "Why does Amazon reject off-white RGB(254,254,254) backgrounds?",
        answer:
          "Amazon automated listing QA checks for pure white RGB(255,255,255) backgrounds on main images. Near-white pixels like RGB(254,254,254) look white to human eyes but fail automated edge and background uniformity checks. SKULint highlights every non-255 pixel in crimson and can auto-fix the background locally.",
      },
      {
        question: "What is Amazon's 85% product frame fill requirement?",
        answer:
          "Amazon Seller Central guidelines state that the product should fill 85% or more of the main image frame. Undersized products appear small in search results and can trigger listing suppression.",
      },
      {
        question: "Does SKULint upload my Amazon product photos to a server?",
        answer:
          "No. All L1 pixel analysis, L1.5 MediaPipe face/hand checks, and L2 XMP/IPTC AI disclosure metadata writes execute 100% locally in your browser.",
      },
    ],
  },
  tiktok_shop: {
    platformId: "tiktok_shop",
    slug: "tiktok-shop",
    title: "TikTok Shop Product Image Requirements & Size Checker (2026)",
    headline: "TikTok Shop Image Guidelines & Pre-Flight Compliance Checker",
    description:
      "Validate TikTok Shop product photos locally: pure white main image background, 600px/800px minimum resolution, 1:1 square aspect ratio, 5 MB file size limit, and 5-image SKU completeness checks.",
    summary:
      "TikTok Shop product listings require clean white main images, square 1:1 aspect ratio, minimum 600×600px (800×800px recommended) resolution, maximum 5 MB file size, and multi-angle SKU completeness.",
    keywords: [
      "TikTok Shop image requirements",
      "TikTok Shop main image size 2026",
      "TikTok Shop product photo checker",
      "TikTok Shop 1:1 square image compliance",
    ],
    faqs: [
      {
        question: "What are the required dimensions for TikTok Shop product images?",
        answer:
          "TikTok Shop enforces a minimum 600×600px floor (with 800×800px or higher recommended for zoom clarity), a 1:1 square aspect ratio for main images, and a maximum file size of 5 MB.",
      },
      {
        question: "How many photos should a TikTok Shop SKU include?",
        answer:
          "TikTok Shop best practices recommend at least 5 distinct product images per SKU. SKULint's batch mode checks SKU set completeness and uses on-device MediaPipe embeddings to flag near-duplicate angles.",
      },
    ],
  },
  walmart: {
    platformId: "walmart",
    slug: "walmart",
    title: "Walmart Marketplace Silo Image Guidelines & Margin Checker (2026)",
    headline: "Walmart Marketplace Product Image & 2.5% Safe Margin Checker",
    description:
      "Audit Walmart Marketplace Silo product images locally: pure white background, 2.5% outer safe margin, cutout halo detection, resolution, and 5 MB file size cap.",
    summary:
      "Walmart Marketplace Silo images require a pure white background, a 2.5% outer safe margin around the product, clean cutout edges without gray halos, and files under 5 MB.",
    keywords: [
      "Walmart Marketplace image requirements",
      "Walmart Silo image guidelines",
      "Walmart 2.5% safe margin product photo",
      "Walmart listing image compliance checker",
    ],
    faqs: [
      {
        question: "What is Walmart's 2.5% safe margin rule for Silo images?",
        answer:
          "Walmart Marketplace recommends keeping the product inside a 2.5% safe border on all four sides so thumbnails and mobile crops never clip the item. SKULint visualizes this safe margin directly over your image.",
      },
      {
        question: "Does Walmart allow gray background-removal halos?",
        answer:
          "No. Automated background removal often leaves low-saturation gray fringing along product edges. SKULint's L1 cutout halo detector flags inner-boundary fringing before upload.",
      },
    ],
  },
  gmc: {
    platformId: "gmc",
    slug: "google-merchant",
    title: "Google Merchant Center (GMC) Image Requirements & 2027 500×500 Rule",
    headline: "Google Merchant Center (GMC) Image Compliance & 2027 Rule Checker",
    description:
      "Prepare your Shopping feed for Google Merchant Center (GMC): 75% subject fill, 500×500 minimum resolution (2027 mandate), 16 MB & 64 MP limits, and zero promotional overlays.",
    summary:
      "Google Merchant Center enforces a 500×500px minimum resolution (including the upcoming 2027 enforcement threshold), 75% product framing, 16 MB file size cap, 64 MP ceiling, and strict bans on promotional text or watermarks.",
    keywords: [
      "Google Merchant Center image requirements",
      "GMC 2027 500x500 image rule",
      "Google Shopping product image checker",
      "GMC 75% fill ratio compliance",
    ],
    faqs: [
      {
        question: "What changes in Google Merchant Center's 2027 image resolution rule?",
        answer:
          "Google Merchant Center's updated threshold enforces a 500×500px minimum image dimension effective January 2027. SKULint checks this 500×500px floor today so your product feed stays ahead of enforcement.",
      },
      {
        question: "What file size and megapixel limits does GMC enforce?",
        answer:
          "Google Merchant Center caps product images at 16 MB and 64 megapixels, and prohibits promotional badges, borders, or watermarks on primary product images.",
      },
    ],
  },
  etsy: {
    platformId: "etsy",
    slug: "etsy",
    title: "Etsy Listing Photo Size, Format & Quality Checker (2026)",
    headline: "Etsy Listing Photo Requirements & Pre-Flight Checker",
    description:
      "Check Etsy product photos before publishing: 635px minimum / 2000px recommended shortest side, no transparent PNG or animated GIF, and 1 MB upload target.",
    summary:
      "Etsy listing photos require at least 635px on the shortest side (2000px+ recommended for high-resolution zoom), forbid transparent PNGs and animated GIFs for primary photos, and recommend keeping files around 1 MB for fast storefront loading.",
    keywords: [
      "Etsy listing photo requirements",
      "Etsy image size checker 2026",
      "Etsy transparent PNG rule",
      "Etsy product photo dimensions 2000px",
    ],
    faqs: [
      {
        question: "What is the recommended image size for Etsy listings in 2026?",
        answer:
          "Etsy requires a minimum of 635px and recommends at least 2000px on the shortest side so shoppers can zoom cleanly on desktop and mobile.",
      },
      {
        question: "Why should I avoid transparent PNGs on Etsy?",
        answer:
          "Etsy's listing photo guidelines advise against transparent PNG backgrounds and animated GIFs because transparency renders unpredictably across light/dark surfaces and email previews.",
      },
    ],
  },
};

export const SLUG_TO_PLATFORM: Record<string, PlatformId> = Object.fromEntries(
  PLATFORM_ORDER.map((id) => [PLATFORM_SEO_PROFILES[id].slug, id]),
);

export function getPlatformBySlug(slug: string): PlatformId | null {
  return SLUG_TO_PLATFORM[slug] ?? null;
}

export function platformUrl(platformId: PlatformId): string {
  return `${SITE_URL}/rules/${PLATFORM_SEO_PROFILES[platformId].slug}`;
}

export function buildSoftwareApplicationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: SITE_NAME,
    url: SITE_URL,
    applicationCategory: "BusinessApplication",
    applicationSubCategory: "E-commerce Product Image Compliance & QA",
    operatingSystem: "Any (Web Browser, Node.js CLI, MCP Server)",
    browserRequirements: "Requires modern web browser with Web Workers and WebAssembly",
    isAccessibleForFree: true,
    license: "https://opensource.org/licenses/MIT",
    codeRepository: REPO_URL,
    softwareVersion: "0.1.0",
    description:
      "Open-source, local-first pre-flight compliance linter, auto-fixer, and AI drift auditor for e-commerce product images across Amazon, TikTok Shop, Walmart, Google Merchant Center (GMC), and Etsy.",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
    featureList: [
      "Pure-white RGB(255,255,255) background heatmap with gradient-aware flood-fill",
      "Subject frame fill (85% Amazon / 75% GMC) and safe margin (1px Amazon / 2.5% Walmart) guides",
      "Cutout halo and gray edge fringing detection",
      "On-device MediaPipe WASM face, hand, and semantic batch near-duplicate detection",
      "One-click background and framing compliance auto-fix",
      "AI Drift Diff with CIEDE2000 (ΔE00) perceptual color drift and structural similarity",
      "Lossless Amazon XMP contains-synthetic-performer & IPTC DigitalSourceType metadata injection with SHA-256 receipts",
      "CLI (@skulint/cli) and Model Context Protocol server (@skulint/mcp-server)",
    ],
    publisher: {
      "@type": "Organization",
      name: SITE_NAME,
      url: SITE_URL,
    },
  };
}

export function buildWebSiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: SITE_URL,
    description:
      "Pre-flight compliance linter, auto-fixer, and AI drift auditor for Amazon, TikTok Shop, Walmart, Google Merchant Center, and Etsy product images.",
    inLanguage: ["en", "zh-CN"],
  };
}

export function buildHomeFaqJsonLd() {
  const gmcResolution = RULE_SETS.gmc.rules.find((r) => r.check === "resolution");
  const gmcMinPx = String(gmcResolution?.params.minPx ?? 500);
  const gmcDeadline = String(gmcResolution?.params.deadline ?? "2027-01-01");

  const faqs = [
    {
      q: "What is SKULint?",
      a: "SKULint is a free, open-source, local-first pre-flight compliance checker, one-click auto-fixer, and AI drift auditor for e-commerce product images across Amazon, TikTok Shop, Walmart, Google Merchant Center (GMC), and Etsy. It verifies pure-white RGB(255,255,255) backgrounds, 85% subject fill, safe margins, cutout halos, on-device MediaPipe face/hand violations, CIEDE2000 color drift, and lossless XMP/IPTC AI disclosure metadata 100% locally in the browser.",
    },
    {
      q: "Can an image editor strip my XMP disclosure?",
      a: "Yes. Re-exporting, optimizing, or converting a file can remove XMP/IPTC metadata. Apply disclosure after your final edit, then recheck the exact file you plan to publish. A SHA-256 receipt identifies those exact exported bytes.",
    },
    {
      q: "What changes for Google Merchant Center (GMC) in January 2027?",
      a: `The bundled GMC ruleset checks a ${gmcMinPx} × ${gmcMinPx} pixel minimum effective ${gmcDeadline}. SKULint checks this threshold now so your catalog stays ahead of enforcement.`,
    },
    {
      q: "Where do my images go during analysis?",
      a: "Nowhere. Pixel, MediaPipe WASM, and metadata checks execute 100% locally inside a Web Worker on your device. No files are uploaded to any server.",
    },
    {
      q: "Do all checks passing guarantee marketplace approval?",
      a: "No. Pixel checks are deterministic, but object boundaries are estimated and large images are downsampled for analysis. High-glare metal, transparent liquids, text claims, and fine print still benefit from human review.",
    },
  ];

  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a,
      },
    })),
  };
}

export function buildRulesIndexJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "2026 E-Commerce Product Image Compliance Rulebooks",
    description:
      "Deterministic product image compliance rules for Amazon, TikTok Shop, Walmart, Google Merchant Center, and Etsy.",
    itemListElement: PLATFORM_ORDER.map((platformId, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: `${RULE_SETS[platformId].label} Image Requirements (v${RULE_SETS[platformId].version})`,
      url: platformUrl(platformId),
      description: PLATFORM_SEO_PROFILES[platformId].summary,
    })),
  };
}

export function buildPlatformRuleJsonLd(platformId: PlatformId) {
  const profile = PLATFORM_SEO_PROFILES[platformId];
  const ruleSet = RULE_SETS[platformId];
  const meta = PLATFORM_META[platformId];
  const url = platformUrl(platformId);

  const breadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: SITE_NAME, item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "Rulebook", item: `${SITE_URL}/rules` },
      { "@type": "ListItem", position: 3, name: ruleSet.label, item: url },
    ],
  };

  const article = {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    headline: profile.headline,
    description: profile.description,
    url,
    version: ruleSet.version,
    author: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
    publisher: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
    about: {
      "@type": "Thing",
      name: `${ruleSet.label} Product Image Guidelines`,
      sameAs: meta.sourceUrl,
    },
    citation: meta.sourceUrl,
  };

  const faq = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: profile.faqs.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };

  return [breadcrumb, article, faq];
}
