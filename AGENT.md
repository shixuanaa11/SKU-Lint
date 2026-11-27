# AGENTS.md — SKULint Engineering & Architecture Guardrails

> **Scope:** Authoritative operational manual for all AI coding agents (Cursor, Claude Code, Codex, Windsurf) working in the **SpecShot** repository.
>
> **Companion Spec:** Always read and enforce `DESIGN.md` (Editorial Monochrome × Contained Film-Burn Amber) alongside this file. If a UI conflict arises between default library styles and `DESIGN.md`, **`DESIGN.md` wins**.

## 1. Project Identity & Non-Negotiable Invariants

**SpecShot** is an open-source, privacy-first e-commerce product image compliance & visual QA workbench ("ESLint for e-commerce images").

### Core Architectural Invariants (NEVER Violate)

1. **100% Local Privacy Guarantee:** User product images MUST NEVER be uploaded to any SpecShot backend or third-party analytics server. All L1 pixel checks, L2 metadata/XMP binary operations, and L1.5 MediaPipe ML inference MUST execute locally in the browser (or local Node.js runtime for CLI/MCP).
2. **BYOK Direct-to-Provider Only:** When users enable L3 Cloud VLM audits, API keys MUST be stored strictly in browser `localStorage` and requests MUST be sent directly from the client to the user-configured OpenAI-compatible endpoint. Never proxy user API keys through Next.js Route Handlers.
3. **Open-Core Boundary:** Detection, visual overlays, local pure-white/85%-fill calibration, binary XMP/IPTC injection + SHA-256 receipts, BYOK VLM audits, CLI, and MCP Server are MIT open-source. Cloud multi-platform AI set generation and Shopify bulk sync are strictly Waitlist/Pro CTA handoffs.
4. **Zero Color Contamination:** Product inspection canvases MUST remain on a strictly neutral monochrome dot-grid (`#EFEFF1` light / `#050505` darkroom). Never place warm amber gradients inside or adjacent to the `<canvas>` viewport.

## 2. Monorepo Map & Tech Stack

**Tooling:** `pnpm` workspaces + `Turborepo` + `TypeScript` (strict mode).

```
specshot/
├── rules/                   # Declarative 2026 platform rule JSONs (amazon, tiktok-shop, walmart, gmc, etsy)
├── packages/
│   ├── core/                # Isomorphic pure TS engine (L1 pixel math, L2 binary XMP/IPTC, L3 BYOK client, Zod schemas)
│   ├── cli/                 # Node.js CLI (`npx specshot`) using `sharp` for L1 decoding
│   └── mcp-server/          # Model Context Protocol server exposing `lint_ecommerce_image` & `inject_ai_disclosure_metadata`
├── apps/
│   └── web/                 # Next.js (App Router) + React 19 + Tailwind CSS v4 + shadcn/ui
│       ├── src/app/         # Routes (including programmatic SEO routes: /amazon-image-checker, etc.)
│       ├── src/components/
│       │   ├── ui/          # STRICTLY shadcn/ui primitives (CLI-installed only)
│       │   ├── brand/       # The 4 contained Film-Burn Amber surfaces (AtmosphericTopBar, BottomBleedCard, etc.)
│       │   └── workbench/   # Domain components (OpticalStage, AuditLedger, DriftDiff, SkuBatch, ByokDrawer)
│       ├── src/workers/     # Dedicated Web Workers for L1 BFS pixel scanning & L1.5 MediaPipe WASM
│       └── src/lib/         # Helpers (`cn`, canvas adapters, SHA-256, localStorage BYOK store)
├── DESIGN.md                # Visual tokens & 90/10 aesthetic constitution
└── AGENTS.md                # This file
```

### Strict Dependency Boundary

- `packages/core` MUST remain runtime-agnostic (zero `window`, `document`, `DOM`, or `sharp` imports). Pixel engines accept raw `{ data: Uint8ClampedArray, width: number, height: number }` buffers so both Browser `ImageData` and Node `sharp` share 100% identical math.

## 3. Mandatory shadcn/ui Component Rules

**Rule:** You MUST source all interactive UI primitives from **shadcn/ui**. **NEVER** hand-roll custom modals, drawers, accordions, tabs, tooltips, dropdowns, checkboxes, or toasts with raw `<div>` overlays.

### Installation & Usage Protocol

1. **Check First, Install via CLI:** Before creating any UI primitive, check `apps/web/src/components/ui/`. If missing, install it using the official CLI inside `apps/web`:

   ```
   pnpm dlx shadcn@latest add <component-name>
   ```

2. **Exact SpecShot Component Mapping:**

   - Pro Beta / Upgrade Modal → `Dialog`
   - BYOK API Configuration Panel → `Sheet` (right slide-over)
   - Workbench Mode Switcher (`01 Pre-Flight` / `02 AI Drift` / `03 SKU Batch`) & Dev Terminal Switcher → `Tabs`
   - Platform Multi-Select Filters & Overlay Controls → `ToggleGroup` / `Toggle`
   - FAQ Section → `Accordion`
   - Human-in-the-Loop Audit Sign-Off Checklist → `Checkbox`
   - BYOK Provider Selector → `Select`
   - Status Notifications (Exported, Copied, Calibrated) → `Sonner` (never `window.alert` / `window.confirm`)
   - Toolbar Shortcut Hints & Metric Explanations → `Tooltip`
   - Metadata / Status Micro-Tags → `Badge`
   - Form Inputs & Buttons → `Input`, `Label`, `Button`
   - Model Lazy-Loading Indicator → `Progress` / `Skeleton`

3. **Reskinning to `DESIGN.md`:**

   - Customize shadcn/ui tokens inside `globals.css` CSS variables (`--primary: #141414`, `--border: #ececee`, etc.) and compose overrides via `cn()` from `@/lib/utils`.
   - Keep `components/ui/` clean and generic; place SpecShot-specific business logic in `components/workbench/` or `components/brand/` wrapping `components/ui/` primitives.
   - Strip default heavy drop shadows (`shadow-sm/md/lg`) from functional workbench primitives to preserve the hairline flat Swiss aesthetic.

4. **Icons:** Use `lucide-react` exclusively with uniform `strokeWidth={1.5}` (`14px`–`16px`). **NEVER** use emojis inside UI labels, buttons, tabs, or badges.

## 4. Next.js (App Router) & React 19 Conventions

### Server vs. Client Component Discipline

- **Server Components by Default:** Every `page.tsx`, `layout.tsx`, and below-the-fold static section (Compliance Matrix, FAQ, Footer, SEO metadata) MUST be a React Server Component (RSC).
- **Push `'use client'` to the Leaves:** Only mark interactive islands (`WorkbenchShell`, `OpticalStage`, `ByokDrawer`, `ProModal`, `ThemeToggle`, `DevTerminalTabs`) with `'use client'`. Never put `'use client'` at the top of `app/layout.tsx` or `app/page.tsx`.
- **Programmatic SEO Sub-Routes:** Implement platform-specific routes (`/amazon-image-checker`, `/tiktok-shop-image-checker`, `/gmc-2027-checker`, `/etsy-photo-checker`) using shared Server Component layouts that export unique static `Metadata` (`title`, `description`, JSON-LD FAQ schema) and pass `defaultPlatforms` + `headline` props into the same `<WorkbenchShell />` component.

### React 19 & State Management Rules

- **Derive, Don't Sync:** NEVER use `useEffect` to compute derived state (e.g., compliance score, error counts, platform pass/fail verdicts, cosine duplicate pairs). Compute them synchronously during render or via lightweight memoization.
- **No Unnecessary Global Stores:** Keep workbench state localized (React state/context or a minimal Zustand store for cross-mode specimen state). Avoid Redux or over-engineered abstractions.
- **Strict Resource Cleanup:**
  - Always call `URL.revokeObjectURL()` immediately after image decoding or file download.
  - Properly terminate Web Workers and release `ImageBitmap` (`.close()`) on unmount or specimen swap to prevent browser memory leaks during batch SKU inspection.
- **Fonts & Assets:** Load `Geist`, `Geist_Mono`, and `Instrument_Serif` exclusively through `next/font/google` in `app/layout.tsx` and expose them via CSS variables (`--font-sans`, `--font-mono`, `--font-serif`).
- **SSR Safety:** Guard all browser-only APIs (`localStorage`, `OffscreenCanvas`, `Worker`, `window.crypto.subtle`) inside event handlers or client effects; never read `localStorage` during initial SSR render to prevent React hydration mismatches.

## 5. Visual QA Engine & Performance Standards

### 4-Layer Progressive Pipeline

1. **L1 Deterministic Pixel Engine (< 50ms):**
   - Run 4-corner BFS flood fill, pure-white `RGB(255,255,255)` heatmap generation, foreground bounding box (85% fill), 1px edge-touch scan, 2.5% Walmart margin scan, 3px halo ring scan, and CIEDE2000 $\Delta E_{00}$ inside a **Web Worker** (`src/workers/pixel.worker.ts`). Never block the main UI thread with pixel loops.
2. **L2 Metadata & Binary XMP/IPTC (< 10ms):**
   - Parse ICC/XMP/IPTC via `exifr` (plus raw byte verification).
   - Binary JPEG APP1 XMP injection (`contains-synthetic-performer` + `compositeSynthetic`) MUST splice cleanly after SOI `0xFFD8`, re-read bytes to verify presence, and compute a real `SHA-256` compliance receipt JSON.
3. **L1.5 On-Device MediaPipe ML (Strict Lazy Loading):**
   - Use `@mediapipe/tasks-vision` exclusively inside a **Web Worker** with `runningMode: "IMAGE"`.
   - **NEVER** load WASM or `.task` models on initial page load. Lazy-load `FaceDetector`/`HandLandmarker` only when Amazon XMP rules are active, `ImageEmbedder` (4.1MB) only in Batch/Drift mode, and `InteractiveSegmenter` (`MagicTouch`, 32MB) only when the user enters cross-background color diff.
   - Host `.task` models & WASM on Cloudflare R2/static CDN with immutable caching; display a subtle monochrome `<Progress />` indicator inside the relevant audit row while loading.
   - **NEVER** use MediaPipe `ImageSegmenter` for product white-background cutouts or OCR text checks.
4. **L3 Optional BYOK Cloud VLM:**
   - Resize images client-side to max `1024px` (JPEG `q=0.8`) before base64 encoding.
   - Parse all VLM responses strictly through **Zod** schemas with graceful fallback if a user's model returns malformed JSON.

## 6. Design System Enforcement Checklist (`DESIGN.md` Binding)

Every PR or component generated by an agent MUST pass these visual checks:

- [ ] **90/10 Rule:** 90% crisp monochrome (`#FFFFFF`, `#FAFAFA`, `#141414`, `#ECECEE`). Warm amber glow is confined ONLY to the 4 brand surfaces (`AtmosphericTopBar`, `FilmBurnHeader`, `FilmBurnSplitBanner`, `BottomBleedCard`) and tiny soft-peach badges (`bg-[#FFF1E6] text-[#C2410C]`).
- [ ] **Obsidian Primary CTAs:** All primary buttons are solid `#141414` (light) / `#FAFAFA` (darkroom). Zero orange or gradient primary buttons.
- [ ] **Tabular Numerals:** All dimensions, scores, percentages, RGB readouts, coordinates, and countdowns use `font-mono tabular-nums`.
- [ ] **Flat Ledger Hierarchy:** Use `divide-y border-border` hairline rows inside the audit ledger—never nest bordered cards inside bordered panes ("no boxes inside boxes").
- [ ] **Film Grain:** Every film-burn gradient container includes the subtle SVG `feTurbulence` `.film-grain` overlay to prevent 8-bit banding.
- [ ] **Darkroom Support:** Every new component supports `.dark` class tokens cleanly with zero hardcoded light-only hex values (except inside intentional dark film-burn headers).

## 7. TypeScript, Validation & Testing Standards

- **Zero `any` Policy:** `strict: true`, `noUncheckedIndexedAccess: true`. Use `unknown` + Zod parsing at every external boundary (file uploads, `rules/*.json`, `localStorage`, BYOK API responses).
- **Declarative Rules:** Never hardcode platform thresholds (e.g., `85%`, `500px`, `5MB`, `2.5%`) scattered inside React components. Import them from `rules/*.json` validated by `packages/core`.
- **Required Unit Tests (`Vitest`):**
  - Every change to `packages/core` MUST include or pass fixture tests covering: `RGB(254,254,254)` detection, bottom 1px shadow edge touch, `<85%` fill ratio, GMC 2027 `<500px` warning, JPEG APP1 XMP injection + readback verification, and CIEDE2000 math accuracy.

## 8. Agent Execution Workflow

Before writing code, ALWAYS follow this sequence:

1. **Inspect Existing Patterns:** Read `DESIGN.md`, `apps/web/src/app/globals.css`, and `apps/web/src/components/ui/` before proposing new components or styles.

2. **Install Missing Primitives:** Run `pnpm dlx shadcn@latest add ...` instead of recreating accessible UI elements.

3. **Respect Package Boundaries:** Place pure algorithms in `packages/core`, worker wrappers in `apps/web/src/workers/`, and UI in `apps/web/src/components/`.

4. **Verify Before Finishing:** Run typecheck, lint, and core tests:

   ```
   pnpm typecheck
   pnpm lint
   pnpm --filter @specshot/core test
   ```

5. **Anti-Cheapness Self-Audit:** Confirm zero emojis in UI, zero orange primary buttons, zero main-thread pixel loops, and zero image uploads to backend endpoints.