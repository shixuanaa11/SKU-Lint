<div align="center">

# SKULint

**Pre-flight compliance checker for e-commerce product images — 100% local, open-source, and free.**

Catch off-white backgrounds, framing errors, cutout halos, and missing AI disclosure tags before Amazon, TikTok Shop, Walmart, Google Merchant, or Etsy rejects your listing.

[![License: MIT](https://img.shields.io/badge/License-MIT-111111?style=flat-square)](./LICENSE)
[![100% Local](https://img.shields.io/badge/Privacy-100%25%20Local-16a34a?style=flat-square)](#privacy-first-by-design)
[![Languages](https://img.shields.io/badge/i18n-EN%20%7C%20%E4%B8%AD%E6%96%87-3f3f46?style=flat-square)](#key-features)

**English** · [简体中文](./README-CH.md)

[Features](#key-features) · [Supported Marketplaces](#supported-marketplaces) · [Development Progress](#development-progress) · [Quick Start](#quick-start) · [Contributing](#contributing)

<br />

![SKULint Workbench — Light Mode](./shots/workbench-light.png)

</div>

---

## Why SKULint?

Every e-commerce team has been there: you finish a photoshoot, upload your main images, and hours later a listing gets suppressed by automated review — because a corner pixel is `RGB(254, 254, 254)` instead of `255`, the subject fills `73%` of the frame instead of `85%`, or a cutout leaves a faint gray halo.

Most tools ask you to **create an account, pay a monthly subscription, and upload unreleased product photos to third-party servers**.

**SKULint takes the opposite approach:**
- **Open & free** — MIT licensed, no sign-up, no watermarks, no usage limits.
- **Zero uploads** — every check runs locally inside your browser. Your unreleased SKU photos never leave your device.
- **Visual & actionable** — instead of a vague pass/fail score, SKULint highlights the exact failing pixels on your image and tells you the exact threshold required by each marketplace.

---

## Key Features

### Visual Pixel Diagnostics
- **Pure-White Heatmap** — Instantly exposes every off-white background pixel (`RGB ≠ 255, 255, 255`) in crimson so you see what marketplace scanners see.
- **Subject Fill & Margin Guides** — Measures how much of the frame your product occupies and checks strict outer-edge safe margins (1px for Amazon, 2.5% for Walmart).
- **Cutout Halo Detection** — Flags gray fringing and rough background-removal edges before shoppers zoom in.
- **Live Pixel Inspector** — Hover anywhere on the canvas to read exact original `RGB` values without overlay interference.

### Multi-Marketplace & Batch Inspection
- Check a single image or drop an entire SKU photo set at once against **Amazon, TikTok Shop, Walmart, Google Merchant (GMC), and Etsy** simultaneously.
- Switch between **Main** and **Secondary** image slots to apply the exact rules that matter for each placement.
- Export clean **JSON audit reports** to share with photographers, retouchers, or catalog teams.

### Lossless AI Disclosure Metadata & Receipts
- Need to comply with marketplace AI-generated media policies? SKULint writes **Amazon synthetic-performer XMP** and **IPTC `DigitalSourceType`** metadata directly into JPEG and PNG files **without re-encoding a single pixel**.
- Generates a verifiable **SHA-256 receipt** tied to the exact exported file bytes.

### Built for Everyday Studio Work
- **Light & Darkroom Modes** — Pure neutral surfaces designed for accurate visual inspection, day or night.
- **Bilingual UI (EN / 中文)** — Defaults to English with instant one-click switching to Chinese, including localized rule explanations and diagnostics.
- **Transparent Rulebook (`/rules`)** — Browse every threshold, severity, and official marketplace policy link in one place.

---

## Screenshots

| Darkroom Mode | Rulebook & Official Policy Links |
| :---: | :---: |
| ![SKULint Workbench — Dark Mode](./shots/workbench-dark.png) | ![SKULint Rulebook](./shots/rules-1440.png) |

---

## Supported Marketplaces

All thresholds live in versioned JSON files under [`rules/`](./rules) and link directly to each platform's official policy documentation:

| Marketplace | Key Checks Included | Official Policy |
| --- | --- | --- |
| **Amazon** | Pure white background, 85% subject fill, 1px border, cutout halo, resolution, sRGB | [Amazon Seller Central (G1881)](https://sellercentral.amazon.com/help/hub/reference/external/G1881?locale=en-US) |
| **TikTok Shop** | Pure white main image, 600px/800px floor, 1:1 ratio, 5 MB cap, 5-image SKU set | [TikTok Shop Academy](https://seller-us.tiktok.com/university/essay?knowledge_id=481891871868714&lang=en) |
| **Walmart** | Pure white Silo background, 2.5% safe margin, cutout halo, 5 MB cap | [Walmart Marketplace Learn](https://marketplacelearn.walmart.com/ca/guides/product-content-page-image-guidelines-requirements) |
| **Google Merchant (GMC)** | 75% subject fill, 500×500 minimum (2027 rule), 16 MB / 64 MP cap | [Google Merchant Center](https://support.google.com/merchants/answer/6324350?hl=en) |
| **Etsy** | 635px minimum / 2000px recommended, no transparent PNG or animated GIF, 1 MB target | [Etsy Legal Policy](https://www.etsy.com/legal/policy/listing-image-requirements/253962679005) |

---

## Privacy-First by Design

- **No backend upload API** — image decoding, pixel scanning, and metadata patching happen strictly on your machine.
- **No tracking or accounts** — open the app, drop a photo, and get results in milliseconds.
- **Auditable open source** — inspect every line of the checking engine and every rule threshold yourself.

---

## Development Progress

SKULint is under active open-source development. Here is what works today and what is coming next:

| Module | What It Does | Status |
| --- | --- | --- |
| **Pixel Compliance Engine (L1)** | Pure-white flood fill, subject fill ratio, 1px / 2.5% safe margins, cutout halo, resolution, aspect ratio, file size, ICC color space, SKU set completeness | ✅ Shipped |
| **Visual Workbench** | Drag-and-drop & batch strip, crimson pure-white heatmap, fill overlay, live RGB hover readout, Light & Darkroom modes, JSON audit export | ✅ Shipped |
| **AI Disclosure Metadata (L2)** | Parse & losslessly inject Amazon XMP `synthetic-performer` and IPTC `DigitalSourceType` into JPEG/PNG + SHA-256 receipts | ✅ Shipped |
| **Marketplace Rulebook (`/rules`)** | Versioned JSON rule sets for 5 marketplaces with direct links to official policy documentation | ✅ Shipped |
| **Bilingual UI (i18n)** | English (default) & Chinese (`中文`) interface, rule explanations, and localized diagnostics | ✅ Shipped |
| **CLI (`@skulint/cli`)** | Batch-lint entire product photo directories and inject XMP/IPTC metadata from terminal or CI pipelines | ✅ Shipped |
| **MCP Server (`@skulint/mcp-server`)** | Standard stdio MCP tools (`lint_ecommerce_image`, `inject_ai_disclosure_metadata`) for AI coding & design agents | ✅ Shipped |
| **AI Drift Diff & Batch Dedup** | Side-by-side real vs AI render CIEDE2000 color drift, structural similarity, and >90% batch duplicate detection | ✅ Shipped |
| **Optional BYOK Vision (L3)** | Bring your own OpenAI-compatible key to detect promotional text overlays, badges, watermarks, props, and packaging text diff | ✅ Shipped |
| **On-Device MediaPipe ML (L1.5)** | Browser-local face/hand/pose landmarker lazy-loaded via Web Worker | 📋 Planned |

---

## Quick Start

Run SKULint locally in two commands (requires **Node.js 22+** and **pnpm 8+**):

```bash
pnpm install
pnpm dev
```

Open [http://localhost:4310](http://localhost:4310) in your browser and drop any product photo onto the canvas.

<details>
<summary><strong>Development commands & project structure</strong></summary>

```bash
pnpm build        # production build
pnpm typecheck    # TypeScript check across the workspace
pnpm test         # run core engine unit tests
pnpm lint         # run ESLint
```

```text
listing-lint/
├── apps/web/          Next.js web workbench & rulebook UI
├── packages/core/     Shared TypeScript compliance & metadata engine (@skulint/core)
├── rules/             Marketplace rule JSON files (easy to update via PR)
└── DESIGN.md          UI design system specification
```

</details>

---

## Contributing

Marketplace rules change frequently — PRs updating thresholds in [`rules/*.json`](./rules), adding new marketplaces, or improving translations are always welcome!

1. Fork the repository
2. Edit a rule file under `rules/` or make your changes
3. Run `pnpm test` and `pnpm typecheck`
4. Open a Pull Request with a link to the updated official marketplace policy

---

## License

Released under the [MIT License](./LICENSE).
