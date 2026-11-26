# SKULint

Open source pre-flight compliance for ecommerce product images. It checks a
photo against the 2026 Amazon, TikTok Shop, Walmart, Google Merchant and Etsy
image rule sets before upload, then can write the AI disclosure metadata into
the file and issue a SHA-256 receipt.

Everything in this build runs locally. There is no upload endpoint, account or
server-side image storage.

- Product + architecture spec: `docs/SPEC.md` (source PRD)
- Design contract: `design.md`
- Rule files: `rules/*.json`

![SKULint workbench](shots/workbench-1440.png)

## What ships in v0.1

| Area | Status |
| --- | --- |
| L1 pixel engine: pure white BFS, subject fill, 1px / 2.5% edge bands, cutout halo, resolution, file size, ICC colour space, aspect ratio, SKU set completeness | Done |
| L2 metadata: ICC, XMP `dc:subject`, IPTC `DigitalSourceType` parsing | Done |
| Local XMP / IPTC injection into JPEG + PNG with compliance receipt | Done |
| Five platform rule sets as community-editable JSON | Done |
| Workbench: drag and drop, batch strip, pure-white heatmap, fill box, safe margin, 4x lens, 1:1 crop preview | Done |
| Report: score, issues with measured vs required values, policy notes, JSON export | Done |
| L1.5 MediaPipe face, hand, embedder and crop-safety models | Not yet |
| L3 BYOK vision audit and text / badge detection | Not yet |
| AI Drift Diff (CIEDE2000, packaging text diff) | Core colour math is ready, UI is not |
| CLI and MCP server packages | Not yet |
| Hosted waitlist / Supabase sync | Not yet. Early-access forms store locally |
| Shopify catalog sweep | Commercial roadmap |

The UI labels unbuilt layers as "In development" on purpose. It does not claim
checks it cannot run.

## Stack

- Next.js 16 App Router, React 19, Tailwind CSS v4
- pnpm workspace + Turborepo, hoisted linker for Turbopack compatibility
- `@skulint/core`: dependency-free TypeScript engine shared by the browser
  worker, tests and, later, the CLI
- Radix Dialog, Phosphor icons, self-hosted Inter and JetBrains Mono
- Vitest for engine tests, Playwright Core (local Edge) for visual QA

## Quickstart

Requirements: Node.js 22+, pnpm 8+.

```bash
pnpm install
pnpm dev          # http://localhost:4310
```

Other commands:

```bash
pnpm build        # production build
pnpm typecheck    # tsc across the workspace
pnpm test         # core engine tests
pnpm samples      # regenerate fixture images (needs Python 3 + Pillow)
pnpm visual       # screenshots + interaction checks, expects `pnpm dev` running
```

### Disk space note

Next 16 + Turbopack works best with a hoisted `node_modules`, which is set in
`.npmrc`. If the system drive is small, point the pnpm store at another volume
before installing:

```bash
pnpm config set store-dir D:\pnpm-store
```

## Project layout

```
listing-lint/
├── apps/web/                 Next.js workbench + marketing pages
│   ├── src/app/              Landing, /lint, /rules
│   ├── src/components/       Design system, workbench, landing
│   ├── src/workers/          Web Worker for decode + L1/L2 analysis
│   └── public/samples/       Generated fixture images
├── packages/core/            Deterministic lint engine
│   ├── src/l1-pixel/         Flood fill, bbox, halo, CIEDE2000
│   ├── src/l2-metadata/      JPEG/PNG parsing, XMP injection, receipts
│   ├── src/report/           Rule evaluation and report assembly
│   └── src/rules/            JSON registry + validation
├── rules/                    Platform rule sets, editable by PR
├── scripts/                  Sample generation, visual checks
├── design.md                 Design system and pre-flight checklist
└── docs/SPEC.md              Product and architecture spec
```

## How a check runs

1. The browser decodes the image to a 1024 px analysis canvas inside a Web
   Worker.
2. L1 floods the background from the corners, measures non-white background
   pixels, the subject bounding box, the outer frame, the 2.5% margin and the
   inner cutout ring.
3. L2 parses JPEG/PNG segments for ICC, XMP and IPTC fields.
4. The rule registry runs only the rules that apply to the selected platforms
   and slot.
5. The report and a magenta heatmap bitmap come back to the main thread. The
   image and its metadata never leave the device.

Metadata injection patches a JPEG APP1 segment or a PNG `iTXt` chunk. The pixel
data is not re-encoded. The receipt hashes the original bytes with SHA-256.

## Adding a rule

Rules are data. Add an object to the relevant `rules/*.json` file:

```json
{
  "id": "px_pure_white",
  "layer": "L1_PIXEL",
  "title": "Pure white background",
  "description": "The connected background must be RGB(255,255,255).",
  "severity": "error",
  "slots": ["main"],
  "check": "pure_white_bg",
  "params": { "maxNonWhiteRatio": 0.005 },
  "overlay": "white_heatmap",
  "policy": "Marketplace policy sentence."
}
```

Supported checks live in `packages/core/src/report/evaluate.ts`. The registry
validates ids, severities, slots and layers at load time, so a typo fails loudly
instead of silently skipping a rule. Changing thresholds never requires a UI
change.

## Privacy model

- L1 and L2 run in this tab. There is no image upload endpoint.
- XMP/IPTC writes and the SHA-256 receipt are generated locally.
- A future BYOK layer only sends the compressed image to the endpoint the user
  configures. The key stays in `localStorage`.
- The early-access form in this build stores its request in `localStorage` and
  makes no network request. The hosted waitlist is not wired yet.

## Testing

```bash
pnpm test
```

The engine suite covers the flood fill, near-white detection, edge and halo
measurement, resolution and set rules, CIEDE2000, JPEG/PNG metadata injection
and XMP merging.

`scripts/visual-check.mjs` loads the site with the local Edge binary, saves
desktop and mobile screenshots, runs the sample analysis and exercises the
disclosure dialog. It fails if the browser console reports an error or a page
overflows horizontally.

## License

MIT. See `LICENSE`.
