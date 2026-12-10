import { NextResponse } from "next/server";
import { PLATFORM_ORDER, RULE_SETS } from "@skulint/core";
import { PLATFORM_META } from "@/lib/platforms";
import { PLATFORM_SEO_PROFILES, REPO_URL, SITE_NAME, SITE_URL, platformUrl } from "@/lib/seo";

export const dynamic = "force-static";

export function GET() {
  const marketplaceLinks = PLATFORM_ORDER.map((id) => {
    const profile = PLATFORM_SEO_PROFILES[id];
    const ruleSet = RULE_SETS[id];
    return `- [${ruleSet.label} Image Requirements (v${ruleSet.version})](${platformUrl(id)}): ${profile.summary}`;
  }).join("\n");

  const officialSources = PLATFORM_ORDER.map(
    (id) => `- ${RULE_SETS[id].label}: ${PLATFORM_META[id].sourceUrl}`,
  ).join("\n");

  const body = `# ${SITE_NAME}

> Open-source, local-first pre-flight compliance linter, one-click auto-fixer, and AI drift auditor for e-commerce product images across Amazon, TikTok Shop, Walmart, Google Merchant Center (GMC), and Etsy.

SKULint runs deterministic pixel checks, on-device MediaPipe WASM face/hand/duplicate detection, and lossless binary XMP/IPTC AI disclosure metadata injection 100% locally in the browser with zero image uploads.

## Core Pages

- [SKULint Home & Workbench (EN)](${SITE_URL}/): Interactive local-first product image compliance checker with Pure-White RGB(255,255,255) Heatmap, 85% Fill Guide, Safe Margin overlay, 4x Loupe, AI Drift Diff (CIEDE2000 ΔE00), and One-Click Auto-Fix.
- [SKULint 中文首页与合规速查 (zh-CN)](${SITE_URL}/zh): 简体中文版跨境电商商品图上架前合规体检介绍、五大平台红线速查与 FAQ。
- [Standalone Workbench](${SITE_URL}/lint): Direct workspace for batch SKU image auditing and URL inspection.
- [2026 Marketplace Rulebook](${SITE_URL}/rules): Complete overview of deterministic compliance rules across all 5 supported marketplaces.
- [Full Machine-Readable Reference](${SITE_URL}/llms-full.txt): Complete rule thresholds, 4-layer architecture, CLI/MCP integration, and FAQs in a single Markdown document.

## Marketplace Compliance Guides

${marketplaceLinks}

## 4-Layer Inspection Architecture

- **L1 · Deterministic Pixel & Format Engine (\`@skulint/core\`)**: Gradient-aware border flood-fill for pure-white RGB(255,255,255) verification, subject fill ratio, 1px/2.5% border touch detection, inner-boundary cutout halo detection, resolution, aspect ratio, file size, and sRGB ICC checks. 100% local.
- **L1.5 · On-Device MediaPipe ML (Browser WASM)**: Local \`blaze_face_short_range\`, \`hand_landmarker\`, and \`mobilenet_v3_small\` models detect unauthorized human faces/hands on main images and flag >90% near-duplicate angles in batch SKU sets without uploading files.
- **L2 · Lossless Binary Metadata & SHA-256 Receipts**: Injects Amazon \`contains-synthetic-performer\` XMP and IPTC \`DigitalSourceType\` tags directly into JPEG/PNG binary chunks without re-encoding pixels, exporting a verifiable SHA-256 receipt JSON.
- **L3 · Optional BYOK Vision Audit**: Opt-in OpenAI-compatible VLM check for promotional text overlays, watermarks, extraneous props, and packaging text fidelity in AI Drift Diff.

## Developer & AI Agent Interfaces

- **Web App**: ${SITE_URL}
- **CLI (\`@skulint/cli\`)**: Batch-lint product image directories in CI/CD (\`--fail-on-warning\`, \`--json\`, \`--report\`).
- **MCP Server (\`@skulint/mcp-server\`)**: Standard stdio Model Context Protocol server exposing \`lint_ecommerce_image\` and \`inject_ai_disclosure_metadata\` tools for AI agents.
- **Source Code (MIT License)**: ${REPO_URL}

## Official Marketplace Policy References

${officialSources}
`;

  return new NextResponse(body, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    },
  });
}
