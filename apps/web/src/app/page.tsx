import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Cpu,
  FileText,
  ShieldCheck,
} from "@phosphor-icons/react/dist/ssr";
import { PLATFORM_ORDER, RULE_SETS } from "@skulint/core";
import { HeroPreview } from "@/components/landing/hero-preview";
import { PrivacyBadge } from "@/components/privacy-badge";
import { SiteFooter } from "@/components/site-footer";
import { Button } from "@/components/ui/button";
import { PLATFORM_META } from "@/lib/platforms";

const layers = [
  {
    id: "L1",
    title: "Pixel engine",
    status: "Available",
    description:
      "Deterministic canvas work: background flood fill, subject bounding box, edge and halo bands. No model download.",
    checks: ["Pure white BFS", "Subject fill", "1px + 2.5% margins", "Cutout halo"],
  },
  {
    id: "L2",
    title: "Metadata",
    status: "Available",
    description:
      "Reads ICC colour space, XMP and IPTC disclosure tags, then writes the same tags back without an upload.",
    checks: ["ICC / sRGB", "dc:subject", "DigitalSourceType", "SHA-256 receipt"],
  },
  {
    id: "L1.5",
    title: "On-device ML",
    status: "In development",
    description:
      "MediaPipe face, hand and embedder models load only when a check needs them, so the first render stays light.",
    checks: ["Face + hand", "Duplicate set", "Crop safety"],
  },
  {
    id: "L3",
    title: "BYOK vision",
    status: "In development",
    description:
      "Point your own OpenAI-compatible key at the image for text, badge and packaging checks. The key will stay in this browser.",
    checks: ["Overlay text", "Badges", "Packaging diff"],
  },
];

export default function HomePage() {
  return (
    <>
      <section className="hero-glow relative overflow-hidden border-b border-line">
        <div
          className="pointer-events-none absolute inset-0 grid-fade opacity-70"
          aria-hidden="true"
        />
        <div className="relative mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
          <div className="grid items-start gap-14 pb-16 pt-12 lg:grid-cols-12 lg:gap-10 lg:pb-20 lg:pt-16">
            <div className="lg:col-span-7 lg:pt-4">
              <p className="reveal text-[11px] font-medium uppercase tracking-[0.16em] text-ink-muted">
                2026 marketplace rule sets
              </p>
              <h1 className="reveal reveal-1 mt-5 text-[clamp(2.3rem,5vw,3.9rem)] font-semibold leading-[1.02] tracking-[-0.045em] text-ink">
                Ship images the
                <span className="block">machine will accept.</span>
              </h1>
              <p className="reveal reveal-2 mt-5 max-w-[46ch] text-[15px] leading-relaxed text-ink-muted sm:mt-6">
                Catch white background, margin and AI disclosure failures
                before review does. Every check runs locally in your browser.
              </p>
              <div className="reveal reveal-3 mt-8 flex flex-wrap items-center gap-3">
                <Button asChild size="lg" variant="primary">
                  <Link href="/lint">
                    Run a check
                    <ArrowRight size={15} weight="bold" aria-hidden="true" />
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline">
                  <Link href="/rules">Rule reference</Link>
                </Button>
              </div>
            </div>

            <div className="reveal reveal-2 lg:col-span-5">
              <HeroPreview />
            </div>
          </div>
        </div>
      </section>

      <div className="border-b border-line bg-panel/50">
        <div className="mx-auto flex max-w-[1320px] flex-col gap-2 px-4 py-3 text-[12px] sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <PrivacyBadge />
            <span className="text-ink-muted">
              Your product photos never leave your browser.
            </span>
          </div>
          <div className="hidden items-center gap-5 font-mono text-[10px] uppercase tracking-[0.08em] text-ink-faint sm:flex">
            <span>L1 pixel</span>
            <span>L2 metadata</span>
            <span>No upload endpoint</span>
          </div>
        </div>
      </div>

      <section
        id="how-it-works"
        className="border-b border-line py-20 lg:py-24"
      >
        <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
          <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-ink-muted">
            The engine
          </p>
          <div className="mt-4 max-w-[46ch]">
            <h2 className="text-[28px] font-semibold leading-[1.1] tracking-[-0.03em] text-ink sm:text-[32px]">
              Four layers, one verdict.
            </h2>
            <p className="mt-3 text-[14px] leading-relaxed text-ink-muted">
              Layers load only when a check needs them. The first pixel pass
              finishes before a model file is ever requested.
            </p>
          </div>

          <div className="mt-10 grid divide-y divide-line border-y border-line sm:grid-cols-2 sm:divide-x lg:grid-cols-4 lg:divide-y-0">
            {layers.map((layer, index) => (
              <div
                key={layer.id}
                className={
                  "relative px-5 py-6 " +
                  (index === 0 ? "sm:pl-0 lg:pl-0" : "") +
                  (index === 2 ? " sm:border-l-0 lg:border-l" : "")
                }
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono text-[11px] tracking-[0.06em] text-accent-bright">
                    {layer.id}
                  </span>
                  <span
                    className={
                      "rounded-full border px-2 py-0.5 text-[10px] " +
                      (layer.status === "Available"
                        ? "border-success/25 bg-success/10 text-success"
                        : "border-line text-ink-faint")
                    }
                  >
                    {layer.status}
                  </span>
                </div>
                <h3 className="mt-5 text-[15px] font-medium text-ink">
                  {layer.title}
                </h3>
                <p className="mt-2 text-[12.5px] leading-relaxed text-ink-muted">
                  {layer.description}
                </p>
                <ul className="mt-5 space-y-1.5 border-t border-line pt-4">
                  {layer.checks.map((check) => (
                    <li
                      key={check}
                      className="font-mono text-[10.5px] leading-relaxed text-ink-faint"
                    >
                      {check}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-b border-line py-20 lg:py-24">
        <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
          <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-ink-muted">
            Diagnostics
          </p>
          <div className="mt-4 max-w-[48ch]">
            <h2 className="text-[28px] font-semibold leading-[1.1] tracking-[-0.03em] text-ink sm:text-[32px]">
              A verdict you can point at.
            </h2>
            <p className="mt-3 text-[14px] leading-relaxed text-ink-muted">
              Every number maps to a region in the canvas. See why a rule failed
              instead of trusting a score.
            </p>
          </div>

          <div className="mt-10 grid gap-3 lg:grid-cols-12">
            <article className="group relative overflow-hidden rounded-lg border border-line bg-panel lg:col-span-7 lg:row-span-2">
              <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
                <div>
                  <p className="mono-label uppercase">PX_PURE_WHITE</p>
                  <h3 className="mt-1.5 text-[16px] font-medium text-ink">
                    Off-white, exposed.
                  </h3>
                </div>
                <span className="rounded-full border border-line bg-white/[0.025] px-2 py-0.5 font-mono text-[10px] text-ink-muted">
                  #FCFCFD
                </span>
              </div>
              <div className="relative aspect-[5/4] overflow-hidden bg-[#0B0C0E]">
                <Image
                  src="/samples/heatmap-preview.png"
                  alt="Product bottle on an off-white background with every non-white pixel highlighted in magenta"
                  fill
                  sizes="(min-width: 1024px) 720px, 100vw"
                  className="object-cover"
                />
                <div className="absolute inset-x-4 bottom-4 flex flex-wrap items-center justify-between gap-2 rounded-md border border-white/10 bg-black/70 px-3 py-2 backdrop-blur">
                  <span className="inline-flex items-center gap-2 text-[11px] text-white">
                    <span
                      className="h-2 w-2 rounded-[2px] bg-[#FF007F]"
                      aria-hidden="true"
                    />
                    Non-white background
                  </span>
                  <span className="font-mono text-[10px] text-white/60">
                    RGB 255 255 255 = pass
                  </span>
                </div>
              </div>
              <div className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="max-w-[52ch] text-[13px] leading-relaxed text-ink-muted">
                  The eye reads this as white. The scanner does not. The heatmap
                  marks every background pixel that is not exactly RGB(255,255,255).
                </p>
                <span className="shrink-0 font-mono text-[10px] uppercase tracking-[0.08em] text-ink-faint">
                  L1 overlay
                </span>
              </div>
            </article>

            <article className="rounded-lg border border-line bg-panel p-5 lg:col-span-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="mono-label uppercase">DISCLOSURE</p>
                  <h3 className="mt-1.5 text-[16px] font-medium text-ink">
                    Metadata that survives upload
                  </h3>
                </div>
                <span className="rounded-full border border-line px-2 py-0.5 font-mono text-[10px] text-ink-muted">
                  JPEG + PNG
                </span>
              </div>
              <p className="mt-3 text-[13px] leading-relaxed text-ink-muted">
                Write the AI disclosure into the file itself, then keep a
                SHA-256 receipt for the original.
              </p>
              <pre className="mt-4 overflow-x-auto rounded-md border border-line bg-[#0A0B0C] p-3 font-mono text-[10.5px] leading-[1.7] text-ink-secondary">
{`<dc:subject>
  contains-synthetic-performer
</dc:subject>
<Iptc4xmpExt:DigitalSourceType>
  .../compositeSynthetic
</Iptc4xmpExt:DigitalSourceType>`}
              </pre>
              <div className="mt-4 flex items-center gap-2 border-t border-line pt-3">
                <FileText size={13} className="text-ink-faint" aria-hidden="true" />
                <span className="hash truncate text-ink-muted">
                  sha256 8488fd56...e20b6
                </span>
                <span className="ml-auto font-mono text-[10px] text-ink-faint">
                  receipt.json
                </span>
              </div>
            </article>

            <article className="rounded-lg border border-line bg-panel p-5 lg:col-span-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="mono-label uppercase">RULE SETS</p>
                  <h3 className="mt-1.5 text-[16px] font-medium text-ink">
                    Snapshot 2026.11
                  </h3>
                </div>
                <Link
                  href="/rules"
                  className="inline-flex items-center gap-1 text-[11px] text-accent-bright transition-colors hover:text-ink"
                >
                  Open
                  <ArrowUpRight size={12} aria-hidden="true" />
                </Link>
              </div>
              <ul className="mt-4 divide-y divide-line border-y border-line">
                {PLATFORM_ORDER.map((platform) => {
                  const set = RULE_SETS[platform];
                  const errors = set.rules.filter(
                    (rule) => rule.severity === "error",
                  ).length;
                  return (
                    <li
                      key={platform}
                      className="flex items-center justify-between gap-3 py-2"
                    >
                      <span className="text-[12px] text-ink-secondary">
                        {PLATFORM_META[platform].label}
                      </span>
                      <span className="flex items-center gap-3 font-mono text-[10px] text-ink-faint">
                        <span className="tnum">{set.rules.length} checks</span>
                        <span className="tnum text-error/80">{errors} hard</span>
                      </span>
                    </li>
                  );
                })}
              </ul>
              <p className="mt-3 text-[11px] leading-relaxed text-ink-faint">
                Rule files are plain JSON. Add a platform without touching the
                engine.
              </p>
            </article>
          </div>
        </div>
      </section>

      <section id="privacy" className="border-b border-line py-20 lg:py-24">
        <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
          <div className="overflow-hidden rounded-lg border border-line bg-panel">
            <div className="grid gap-10 p-6 sm:p-9 lg:grid-cols-12 lg:p-12">
              <div className="lg:col-span-6">
                <ShieldCheck
                  size={22}
                  weight="regular"
                  className="text-success"
                  aria-hidden="true"
                />
                <h2 className="mt-5 max-w-[18ch] text-[28px] font-semibold leading-[1.12] tracking-[-0.03em] text-ink sm:text-[32px]">
                  Your product photos never leave the browser.
                </h2>
                <p className="mt-4 max-w-[48ch] text-[14px] leading-relaxed text-ink-muted">
                  Pixel analysis and metadata writes run on this device. There
                  is no upload endpoint, no account, and no image storage on a
                  server.
                </p>
                <div className="mt-6 flex flex-wrap items-center gap-2">
                  <PrivacyBadge />
                  <span className="rounded-full border border-line px-2.5 py-1 text-[11px] text-ink-muted">
                    No upload API
                  </span>
                  <span className="rounded-full border border-line px-2.5 py-1 text-[11px] text-ink-muted">
                    No key required
                  </span>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="divide-y divide-line border-y border-line">
                  <PrivacyRow
                    icon={<Cpu size={16} aria-hidden="true" />}
                    title="L1 and L2, on device"
                    body="Canvas bytes and metadata are parsed in a Web Worker. Nothing is queued for upload."
                  />
                  <PrivacyRow
                    icon={<FileText size={16} aria-hidden="true" />}
                    title="Disclosure written in-page"
                    body="XMP and IPTC fields are injected into the file binary and exported with a SHA-256 receipt."
                  />
                  <PrivacyRow
                    icon={<ShieldCheck size={16} aria-hidden="true" />}
                    title="BYOK will be explicit"
                    body="When the vision layer ships, only the compressed image will go to the endpoint you configure."
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-20 lg:py-24">
        <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-lg border border-line-strong bg-panel p-7 sm:p-10 lg:p-12">
            <div className="relative flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-accent-bright">
                  Start pre-flight
                </p>
                <h2 className="mt-4 max-w-[20ch] text-[30px] font-semibold leading-[1.08] tracking-[-0.035em] text-ink sm:text-[36px]">
                  Run the checks before the machine does.
                </h2>
                <p className="mt-4 max-w-[52ch] text-[13.5px] leading-relaxed text-ink-muted">
                  Free, local, no account. Three sample images are ready if you
                  want to watch a rule fail first.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Button asChild size="lg" variant="primary">
                  <Link href="/lint">
                    Run a check
                    <ArrowRight size={15} weight="bold" aria-hidden="true" />
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline">
                  <Link href="/rules">Rule reference</Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <SiteFooter />
    </>
  );
}

function PrivacyRow({
  icon,
  title,
  body,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
}) {
  return (
    <div className="flex gap-3 py-4 first:pt-0 last:pb-0">
      <span className="mt-0.5 text-ink-faint">{icon}</span>
      <div>
        <h3 className="text-[13px] font-medium text-ink">{title}</h3>
        <p className="mt-1 text-[12px] leading-relaxed text-ink-muted">{body}</p>
      </div>
    </div>
  );
}
