import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { PrivacyBadge } from "@/components/privacy-badge";

const productLinks = [
  { href: "/lint", label: "Workbench" },
  { href: "/rules", label: "Rule reference" },
  { href: "/#how-it-works", label: "How it works" },
];

const engineLinks = [
  { href: "/rules#amazon", label: "Amazon rule set" },
  { href: "/rules#tiktok_shop", label: "TikTok Shop rule set" },
  { href: "/#privacy", label: "Privacy model" },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto max-w-[1320px] px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-6">
            <Logo />
            <p className="mt-4 max-w-[42ch] text-[13px] leading-relaxed text-ink-muted">
              Pre-flight compliance for ecommerce product images. Deterministic
              checks, local processing, and a receipt you can keep.
            </p>
            <PrivacyBadge className="mt-5" />
          </div>

          <div className="md:col-span-3">
            <h2 className="mono-label uppercase text-ink-muted">Product</h2>
            <ul className="mt-3 space-y-2">
              {productLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-[13px] text-ink-secondary transition-colors hover:text-ink"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-3">
            <h2 className="mono-label uppercase text-ink-muted">Engine</h2>
            <ul className="mt-3 space-y-2">
              {engineLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-[13px] text-ink-secondary transition-colors hover:text-ink"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-line pt-5 text-[11px] text-ink-faint sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 SKULint. Open source under MIT.</p>
          <p className="text-ink-faint">
            Rule set snapshot 2026.11. Verify against live marketplace policy
            before publishing.
          </p>
        </div>
      </div>
    </footer>
  );
}
