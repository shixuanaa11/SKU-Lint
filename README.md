<div align="center">

# SKU-Lint

**Free, open-source e-commerce product image checker supporting 5 marketplaces: Amazon, TikTok Shop, Walmart, Google Merchant (GMC), and Etsy — 100% local in your browser.**

Catch off-white backgrounds (`RGB 254`), framing & margin violations, cutout halos, unauthorized hands/faces, AI color drift, and missing AI disclosure metadata before marketplace review suppresses your listing.

[![License: MIT](https://img.shields.io/badge/License-MIT-111111?style=flat-square)](./LICENSE)
[![Local-First](https://img.shields.io/badge/Privacy-Local--First-16a34a?style=flat-square)](#how-it-works-4-layer-inspection-architecture)
[![Languages](https://img.shields.io/badge/i18n-EN%20%7C%20%E4%B8%AD%E6%96%87-3f3f46?style=flat-square)](#core-features)

**English** · [简体中文](./README-CH.md)

[Try Live App](https://www.sku-lint.cn) · [Demo Video](./shots/demo-showcase.mp4) · [Core Features](#core-features) · [How It Works](#how-it-works-4-layer-inspection-architecture) · [Supported Marketplaces](#supported-marketplaces) · [Quick Start](#quick-start)

<br />

[![SKULint Interactive Demo Walkthrough](./shots/demo-walkthrough.gif)](./shots/demo-showcase.mp4)

**[▶ Watch Full 1080p Demo Video (MP4)](./shots/demo-showcase.mp4)** · **[Open Live Workbench →](https://www.sku-lint.cn)**

</div>

---

## 🎬 Demo

Watch the interactive preview above (or open the [full 1080p MP4 showcase](./shots/demo-showcase.mp4)), and explore each capability below:

| 01 · Pre-Flight Pixel Diagnostics (`10 / 21 passed`) | One-Click Auto-Fix (`10 / 21 → 14 / 21 passed`) |
| :---: | :---: |
| ![Pre-Flight Workbench — Light Mode](./shots/workbench-preflight-light.png) | ![One-Click Auto-Fix Result](./shots/workbench-autofix.png) |
| *Checks Amazon, TikTok Shop, Walmart, GMC & Etsy in one pass. Magenta Pure-White Heatmap exposes `RGB(254,254,254)` background (`100%` non-white) and `4,092 px` 1px frame touches.* | *Gradient-aware flood-fill snaps the connected background to pure `RGB(255,255,255)` while preserving product edges, re-runs all 5 marketplace rulesets, and downloads the compliant output.* |

| Darkroom Inspection Mode | 02 · AI Drift Diff (Real vs. AI Render) |
| :---: | :---: |
| ![Pre-Flight Workbench — Darkroom Mode](./shots/workbench-preflight-dark.png) | ![AI Drift Diff Workbench](./shots/workbench-drift-diff.png) |
| *Neutral darkroom surface with Fill Guide, Margin overlay, 4× Loupe, and live RGB pixel readout.* | *Side-by-side CIEDE2000 (`ΔE00`) perceptual color drift, structural similarity, and optional L3 packaging text audit.* |

<div align="center">

![Marketplace Rulebook with Official Policy Links](./shots/rules-marketplace.png)
*Transparent Rulebook (`/rules`) — every threshold is versioned in JSON and linked directly to official marketplace documentation.*

</div>

---

## Core Features

### 1. Visual Pixel Pre-Flight (`01 Pre-Flight`)
- **Pure-White Background Heatmap**: Highlights every non-`RGB(255,255,255)` background pixel in crimson so you see exactly what marketplace scanners flag.
- **Subject Fill & Safe Margin Guides**: Computes the product bounding box, checks frame fill targets (e.g., Amazon `≥ 85%`, GMC `≥ 75%`), and inspects outer safe margins (`1px` border for Amazon, `2.5%` margin for Walmart).
- **Cutout Halo & Fringe Detection**: Scans the inner subject boundary for low-saturation gray fringing left behind by automated background removal.
- **4× Loupe & Live RGB Inspector**: Inspect pixel edges at 4× magnification or hover anywhere to read exact raw `RGB` values without overlay interference.
- **Batch SKU Inspection & Remote URL Import**: Drop an entire SKU photo set at once (checking set completeness & near-duplicates) or paste any public product image URL via `/api/fetch-image`.

### 2. On-Device MediaPipe ML Inspection (`L1.5 · Browser WASM`)
- **Face & Hand Violation Detection**: Powered by `@mediapipe/tasks-vision` (`blaze_face_short_range` + `hand_landmarker`) running 100% locally in browser WebAssembly — catches unauthorized human faces or hands in main product images without uploading a single byte.
- **Semantic Batch Deduplication**: Uses local `mobilenet_v3_small` (`ImageEmbedder` with L2 normalization) to compute semantic image embeddings and flag near-duplicate angles across an entire SKU photo set.
- **Zero Initial Overhead**: WASM runtime and local TFLite/Task models (`/mediapipe/wasm`, `/mediapipe/models`) are lazy-loaded only on first invocation, with automatic fallback to Google's MediaPipe CDN if local assets are absent.

### 3. One-Click Compliance Auto-Fix (`/api/fix`)
- Automatically repairs failing white backgrounds and framing issues using the same gradient-aware flood-fill algorithm as the linter, snapping connected background pixels to pure `RGB(255,255,255)` while preserving white interior labels and light-colored packaging.
- Reframes the subject to meet target fill and safe margin rules, then re-runs the linter and downloads the compliant output.

### 4. AI Drift Diff (`02 AI Drift Diff`)
- Designed for teams using AI image generators or virtual studios: compare the **Original Real Photo** against an **AI-Generated Render** side-by-side.
- Measures **CIEDE2000 (`ΔE00`) perceptual color drift** across different backgrounds (auto-foreground or click-to-sample) and **structural similarity**.
- Optionally runs an **L3 BYOK Packaging & Logo Audit** to catch hallucinated text, typos, warped logos, or altered hardware details.

### 5. Lossless AI Disclosure Metadata & SHA-256 Receipts (L2)
- Writes **Amazon `contains-synthetic-performer` XMP** and **IPTC `DigitalSourceType`** (`compositeSynthetic`, `trainedAlgorithmicMedia`, `algorithmicMedia`) directly into JPEG and PNG binary streams **without re-encoding a single pixel**.
- Exports a verifiable **SHA-256 compliance receipt JSON** bound to the exact output bytes.

### 6. CLI, MCP Server & Agent Skill for CI/CD and AI Agents
- **`@skulint/cli`**: Batch-lint product image directories in terminal or CI pipelines (`--fail-on-warning`, `--json`, `--report`), inject lossless XMP/IPTC disclosure metadata (`skulint inject`), and compare AI color drift (`skulint drift`).
- **`@skulint/mcp-server`**: Standard stdio Model Context Protocol server exposing `lint_ecommerce_image`, `inject_ai_disclosure_metadata`, and `compare_ai_drift` tools so AI coding/design agents can audit product images automatically.
- **Agent Skill (`skills/skulint`)**: Reusable `SKILL.md` for Claude Code, Cursor, Codex, and Antigravity (`npx skills add shixuanaa11/SKU-Lint`).

---

## How It Works: 4-Layer Inspection Architecture

SKULint separates deterministic local checks from optional on-device ML and cloud vision models so every rule runs at the lowest cost and highest privacy possible:

```mermaid
flowchart LR
    Input["Product Image(s) / URL"] --> L1["L1 · Deterministic Pixel Engine<br/>(@skulint/core)"]
    L1 --> L15["L1.5 · On-Device MediaPipe ML<br/>(Browser WASM)"]
    L1 --> L2["L2 · Binary Metadata & XMP/IPTC<br/>(Lossless Patch + SHA-256)"]
    L1 --> L3["L3 · Optional BYOK Vision Audit<br/>(Direct or Stateless /api/vlm Relay)"]
    L1 --> Fix["Auto-Fix Engine<br/>(sharp + Gradient Flood-Fill)"]
    L15 --> Report["Unified Audit Report & Visual Overlays"]
    L2 --> Report
    L3 --> Report
```

### Layer Breakdown

| Layer | Runtime | What It Checks & How It Works | Network / Privacy |
| --- | --- | --- | --- |
| **L1 · Pixel & Format Engine** | Browser / Node (`@skulint/core`) | **Gradient-aware border flood-fill** traces connected near-white/transparent background from image edges without leaking into white interior product labels; computes subject bounding box, fill ratio, 1px / 2.5% border touches, inner-boundary cutout halo ratio, resolution, aspect ratio, file size, ICC sRGB profile, and multi-image SKU completeness against versioned JSON rulebooks (`rules/*.json`). | **100% Local** (zero uploads) |
| **L1.5 · On-Device ML** | Browser WASM (`@mediapipe/tasks-vision`) | Lazy-loads local MediaPipe TFLite/Task models (`blaze_face_short_range`, `hand_landmarker`, `mobilenet_v3_small`) to detect human faces & hands on main images and compute semantic embeddings for **>90% batch near-duplicate detection**. | **100% Local** (runs in browser WASM) |
| **L2 · Metadata & Receipts** | Browser / Node (`@skulint/core`) | Parses JPEG APP1/APP13 and PNG `iTXt`/`eXIf`/`iCCP` chunks directly in binary. Injects Amazon XMP & IPTC `DigitalSourceType` segments losslessly (no DCT/pixel recompression) and hashes exact file bytes with WebCrypto/Node SHA-256. | **100% Local** (zero re-encoding) |
| **L3 · BYOK Vision Audit** | User's OpenAI-compatible VLM | Optional semantic inspection for promotional badges (`20% OFF`), watermarks, text overlays, extraneous props, and packaging text fidelity in AI Drift Diff. Browser calls your provider directly and automatically falls back to the local stateless `/api/vlm` relay only if blocked by CORS (keys are never stored or logged). | **Opt-in BYOK only** |

---

## Supported Marketplaces

All thresholds live in versioned JSON files under [`rules/`](./rules) and link directly to each platform's official policy documentation:

| Marketplace | Key Checks Included | Official Policy |
| --- | --- | --- |
| **Amazon** | Pure white background (`RGB 255`), 85% subject fill, 1px pure-white border, cutout halo, resolution, sRGB | [Amazon Seller Central (G1881)](https://sellercentral.amazon.com/help/hub/reference/external/G1881?locale=en-US) |
| **TikTok Shop** | Pure white main image, 600px/800px floor, 1:1 ratio, 5 MB cap, 5-image SKU set | [TikTok Shop Academy](https://seller-us.tiktok.com/university/essay?knowledge_id=481891871868714&lang=en) |
| **Walmart** | Pure white Silo background, 2.5% safe margin, cutout halo, 5 MB cap | [Walmart Marketplace Learn](https://marketplacelearn.walmart.com/ca/guides/product-content-page-image-guidelines-requirements) |
| **Google Merchant (GMC)** | 75% subject fill, 500×500 minimum (2027 rule), 16 MB / 64 MP cap | [Google Merchant Center](https://support.google.com/merchants/answer/6324350?hl=en) |
| **Etsy** | 635px minimum / 2000px recommended, no transparent PNG or animated GIF, 1 MB target | [Etsy Legal Policy](https://www.etsy.com/legal/policy/listing-image-requirements/253962679005) |

---

## Quick Start

Requires **Node.js 22+** and **pnpm 8+**.

### Web Workbench

```bash
pnpm install
pnpm dev
```

Open [http://localhost:4310](http://localhost:4310) in your browser and drop any product photo (or click **Sample 1 / 2 / 3** or **Load demo pair** in `02 AI Drift Diff`).

### CLI (`@skulint/cli`)

```bash
# Lint a folder of product images against Amazon & GMC rules
node packages/cli/dist/index.js ./product-photos -p amazon,gmc -s main --report audit.json

# Losslessly inject Amazon & IPTC AI disclosure metadata + SHA-256 receipt
node packages/cli/dist/index.js inject ./hero.jpg --synthetic-performer --digital-source compositeSynthetic

# Compare original real product photo vs. AI-generated render (CIEDE2000 ΔE00)
node packages/cli/dist/index.js drift ./real.jpg ./ai-render.png --max-delta-e 10
```

### MCP Server (`@skulint/mcp-server`)

Add SKULint to any MCP-compatible AI client (Claude Desktop, Cursor, Antigravity, etc.):

```json
{
  "mcpServers": {
    "skulint": {
      "command": "node",
      "args": ["packages/mcp-server/dist/index.js"]
    }
  }
}
```

### Agent Skill (`skills/skulint`)

Install the reusable Agent Skill in Claude Code, Cursor, Codex, or Antigravity:

```bash
npx skills add shixuanaa11/SKU-Lint
```

<details>
<summary><strong>Workspace commands & repository structure</strong></summary>

```bash
pnpm build        # production build across all packages
pnpm typecheck    # TypeScript check across the workspace
pnpm test         # run @skulint/core unit tests
pnpm lint         # run ESLint
```

```text
listing-lint/
├── apps/web/               Next.js workbench, API routes (/api/fix, /api/fetch-image, /api/vlm), & rulebook UI
├── packages/core/          Shared TypeScript L1 pixel, drift, & L2 metadata engine (@skulint/core)
├── packages/cli/           Terminal & CI batch compliance CLI (@skulint/cli)
├── packages/mcp-server/    Stdio MCP server for AI agents (@skulint/mcp-server)
├── rules/                  Versioned marketplace rule JSON files (PR-friendly)
└── shots/                  README screenshots and demo walkthrough
```

</details>

---

## Contributing

Marketplace policies evolve constantly — PRs updating thresholds in [`rules/*.json`](./rules), adding new marketplaces, or improving translations are always welcome:

1. Fork the repository
2. Edit a rule file under `rules/` or implement your improvement
3. Run `pnpm test` and `pnpm typecheck`
4. Open a Pull Request with a link to the official marketplace policy when changing rules

---

## License

Released under the [MIT License](./LICENSE).
