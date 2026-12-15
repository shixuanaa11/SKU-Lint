---
name: skulint
description: Audits e-commerce product images locally for Amazon, TikTok Shop, Walmart, Google Merchant Center (GMC), and Etsy compliance, injects lossless XMP/IPTC AI disclosure metadata with SHA-256 receipts, and compares original vs. AI-generated photos for CIEDE2000 color drift. Use when checking product photos before listing, fixing pure-white background or margin rejections, writing Amazon contains-synthetic-performer tags, or verifying AI-generated SKU renders.
---

# SKULint — E-Commerce Product Image Pre-Flight QA

Run deterministic, 100% local compliance checks on product images before marketplace upload. No images leave the machine.

## Tool Selection (MCP First, CLI Fallback)

1. **If the `skulint` MCP server is connected**, call its tools directly:
   - `lint_ecommerce_image` — Single image audit (`filePath` or `imageBase64`, `platforms`, `slot`, `batchCount`).
   - `inject_ai_disclosure_metadata` — Lossless JPEG/PNG XMP & IPTC writer + SHA-256 compliance receipt.
   - `compare_ai_drift` — Local CIEDE2000 color shift ($\Delta E_{00}$) and structural similarity between real and AI images.

2. **Otherwise, use the CLI** (via `npx @skulint/cli` or local build `node packages/cli/dist/index.js`):
   ```bash
   # Audit a single file or an entire SKU directory
   npx @skulint/cli ./sku-dir --platform amazon,tiktok_shop,walmart,gmc,etsy --slot main --json

   # Losslessly inject AI disclosure XMP/IPTC + SHA-256 receipt
   npx @skulint/cli inject ./hero.jpg --synthetic-performer --digital-source compositeSynthetic

   # Compare original real photo vs. AI-generated render
   npx @skulint/cli drift ./real.jpg ./ai-render.png --max-delta-e 10 --json
   ```

## Workflow Selection

Choose the workflow matching the user's goal:

- **Pre-flight listing audit** → Run Workflow A.
- **AI disclosure tagging (Amazon 2026 / GMC / Shopify)** → Run Workflow B.
- **AI render fidelity check (Midjourney / Flux / Photoroom)** → Run Workflow C.

### Workflow A: Multi-Platform Pre-Flight Audit

1. Identify target marketplaces (`amazon`, `tiktok_shop`, `walmart`, `gmc`, `etsy`) and slot (`main` or `secondary`). Default to all 5 platforms and `main` when unspecified.
2. Run `lint_ecommerce_image` (for 1 file) or `skulint <dir> --json` (for a SKU folder so `batchCount`, TikTok's 5-image rule, Amazon's bulk `ASIN.MAIN.jpg` naming check, and near-duplicate angle detection `>90%` run automatically).
3. Summarize blocking `error` items first, then `warning` and `info` items, quoting exact measured vs. expected values from the report.
4. For `px_pure_white`, `px_fill_ratio`, or `px_edge_touch` errors, recommend exact pixel/framing fixes (e.g., snap connected background to `RGB(255,255,255)`, frame subject to 85–90% longest side, preserve 2.5% pure-white margin for Walmart).

### Workflow B: Lossless AI Disclosure Injection

1. Confirm which disclosures apply:
   - `amazon_synthetic_performer` (`dc:subject` → `contains-synthetic-performer`) when the image contains an AI-generated photorealistic person or hand.
   - `gmc_composite_synthetic` (`Iptc4xmpExt:DigitalSourceType` → `compositeSynthetic`) when the image uses an AI-synthesized background or composite scene.
2. Run `inject_ai_disclosure_metadata` or `skulint inject <file>` on JPEG or PNG inputs.
3. Return both paths to the user:
   - The disclosed image (`<name>.disclosed.<ext>`), written without re-encoding pixels.
   - The `.compliance-receipt.json` containing original SHA-256 hash, timestamp, and injected fields (serves as audit proof if a marketplace strips XMP on ingest).
4. Re-run `lint_ecommerce_image` on the disclosed file to confirm `hasAmazonSyntheticXmp: true` / `iptcDigitalSourceType` is readable.

### Workflow C: AI Drift Diff (Real vs. AI Render)

1. Run `compare_ai_drift` or `skulint drift <original> <generated> --json`.
2. Interpret CIEDE2000 color shift ($\Delta E_{00}$):
   - `<= 5`: Pass (within visual tolerance).
   - `5 – 10`: Warning (noticeable color shift; inspect lighting/white balance).
   - `> 10`: Error (high risk of "item not as described" returns).
3. If the product moved from a white studio backdrop onto a complex lifestyle background, pass normalized `[x, y]` sample points on the product body to `compare_ai_drift` for higher color accuracy.
4. Always note the QA boundary: high-glare metal/glass, transparent liquids, tiny ingredient labels, and fine knit textures still require a 100% zoom human review (or a VLM pass for packaging text spelling).

## Output Template

Present audit findings concisely in this structure:

```markdown
## SKULint Pre-Flight Summary — <file-or-folder>

- **Overall Status**: `pass` | `warning` | `high_risk_suppression` (Score: `<score>/100`)
- **Dimensions / Format**: `<W>x<H>` · `<FORMAT>` · `<colorSpace>` · `<size>`
- **Metadata**: Amazon XMP `<present|missing>` · IPTC DigitalSourceType `<value|none>`

### Blocking Errors
- `[<platform>] <ruleId>` — `<measured>` (expected `<expected>`): <concrete fix>

### Warnings & Human Checks
- `[<platform>] <ruleId>` — <message>

### Next Action
- <exact command or remediation step>
```

## Reference

- For the full 5-marketplace rule thresholds and policy basis, see [references/marketplace-rules.md](references/marketplace-rules.md).
