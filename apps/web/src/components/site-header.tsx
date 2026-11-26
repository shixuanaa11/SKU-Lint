"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight } from "@phosphor-icons/react";
import { Logo } from "@/components/brand/logo";
import { PrivacyBadge } from "@/components/privacy-badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const links = [
  { href: "/lint", label: "Workbench" },
  { href: "/rules", label: "Rules" },
  { href: "/#privacy", label: "Privacy" },
];

export function SiteHeader() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 h-14 border-b border-line bg-canvas/85 backdrop-blur-xl">
      <div className="mx-auto flex h-full max-w-[1320px] items-center gap-6 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="shrink-0 rounded-sm focus-visible:outline-offset-4"
          aria-label="SKULint home"
        >
          <Logo />
        </Link>

        <nav
          aria-label="Main"
          className="hidden items-center gap-0.5 text-[13px] md:flex"
        >
          {links.map((link) => {
            const active =
              link.href === "/lint"
                ? pathname === "/lint"
                : link.href === "/rules"
                  ? pathname === "/rules"
                  : false;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "rounded-md px-2.5 py-1.5 text-ink-muted transition-colors duration-150 hover:bg-white/[0.045] hover:text-ink",
                  active && "bg-white/[0.05] text-ink",
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-3">
          <PrivacyBadge className="hidden sm:inline-flex" />
          <Button asChild variant="primary" size="sm">
            <Link href="/lint">
              Run a check
              <ArrowRight size={14} weight="bold" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </div>
    </header>
  );
}
