"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Aperture, ArrowUpRight, Menu, Moon, Sparkles, Sun } from "lucide-react";
import { CustomWorkflowModal } from "@/components/brand/custom-workflow-modal";
import { CompactLanguageButton } from "@/components/language-toggle";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Toaster } from "@/components/ui/sonner";
import { useI18n } from "@/lib/i18n/provider";
import { UI_COPY } from "@/lib/i18n/ui";
import { cn } from "@/lib/utils";

export const REPOSITORY = "https://github.com/shixuanaa11/SKU-Lint";

export function MonochromeNavbar() {
  const pathname = usePathname();
  const { locale, href } = useI18n();
  const copy = UI_COPY[locale].nav;
  const [dark, setDark] = useState(false);
  const [menu, setMenu] = useState(false);
  const [customOpen, setCustomOpen] = useState(false);

  const homeHref = href("/");
  const lintHref = href("/lint");
  const rulesHref = href("/rules");
  const agentsHref = href("/developers");

  const navLinks = [
    { label: copy.home, href: homeHref, key: "home" },
    { label: copy.workbench, href: lintHref, key: "lint" },
    { label: copy.rules, href: rulesHref, key: "rules" },
    { label: copy.forAgents, href: agentsHref, key: "agents" },
  ];

  useEffect(() => {
    try {
      const saved = localStorage.getItem("skulint.darkroom") === "true";
      setDark(saved);
      document.documentElement.classList.toggle("dark", saved);
    } catch {
      /* Session-only theme when storage is unavailable. */
    }
  }, []);

  function toggleTheme() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("skulint.darkroom", String(next));
    } catch {
      /* Session-only theme. */
    }
  }

  return (
    <nav
      aria-label="Main navigation"
      className="glass-island mx-auto flex h-[54px] w-full max-w-[1248px] items-center justify-between gap-4 rounded-full px-4 sm:px-5 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
    >
      <div className="flex items-center gap-7">
        <Link
          href={homeHref}
          aria-label={copy.homeAria}
          className="flex items-center gap-2 text-[15px] font-medium tracking-[-0.025em] text-foreground transition-opacity hover:opacity-80"
        >
          <Aperture size={19} strokeWidth={1.7} />
          <span>SKULint</span>
        </Link>

        <div className="hidden items-center gap-1 md:flex">
          {navLinks.map((item) => {
            const active =
              item.key === "home"
                ? pathname === "/" || pathname === "/zh"
                : item.key === "lint"
                  ? pathname === "/lint" || pathname === "/zh/lint"
                  : item.key === "rules"
                    ? pathname === "/rules" ||
                      pathname.startsWith("/rules/") ||
                      pathname === "/zh/rules" ||
                      pathname.startsWith("/zh/rules/")
                    : item.key === "agents"
                      ? pathname === "/developers" || pathname === "/zh/developers"
                      : false;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "rounded-full px-3.5 py-1.5 text-[13.5px] transition-colors duration-200",
                  active
                    ? "bg-accent font-medium text-foreground"
                    : "text-ink-secondary hover:bg-[var(--hover-fill)] hover:text-foreground",
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
      </div>

      <div className="flex items-center gap-1">
        <Button
          variant="outline"
          size="sm"
          className="hidden h-8 rounded-full px-3.5 text-[12.5px] sm:inline-flex"
          onClick={() => setCustomOpen(true)}
        >
          <Sparkles size={13} />
          {copy.customWorkflow}
        </Button>
        <CompactLanguageButton />
        <Button
          variant="ghost"
          size="icon"
          className="rounded-full"
          onClick={toggleTheme}
          aria-label={copy.toggleTheme}
          aria-pressed={dark}
        >
          {dark ? <Sun size={15} /> : <Moon size={15} />}
        </Button>
        <Button
          asChild
          variant="primary"
          size="sm"
          className="ml-1 h-8 rounded-full px-4 text-[13px]"
        >
          <a href={REPOSITORY} target="_blank" rel="noreferrer">
            GitHub
            <ArrowUpRight size={14} />
          </a>
        </Button>
        <Sheet open={menu} onOpenChange={setMenu}>
          <SheetTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="rounded-full md:hidden"
              aria-label={copy.openNav}
            >
              <Menu size={18} />
            </Button>
          </SheetTrigger>
          <SheetContent>
            <SheetHeader>
              <SheetTitle>SKULint</SheetTitle>
              <SheetDescription>{copy.mobileDesc}</SheetDescription>
            </SheetHeader>
            <div className="mt-4 flex flex-col gap-1 px-2">
              {navLinks.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenu(false)}
                  className="rounded-lg px-3 py-2.5 text-[14px] text-foreground hover:bg-[var(--hover-fill)]"
                >
                  {item.label}
                </Link>
              ))}
              <button
                type="button"
                onClick={() => {
                  setMenu(false);
                  setCustomOpen(true);
                }}
                className="rounded-lg px-3 py-2.5 text-left text-[14px] font-medium text-foreground hover:bg-[var(--hover-fill)]"
              >
                {copy.customWorkflow}
              </button>
              <a
                href={REPOSITORY}
                target="_blank"
                rel="noreferrer"
                className="rounded-lg px-3 py-2.5 text-[14px] text-ink-secondary hover:bg-[var(--hover-fill)]"
              >
                GitHub
              </a>
            </div>
          </SheetContent>
        </Sheet>
      </div>
      <CustomWorkflowModal open={customOpen} onOpenChange={setCustomOpen} />
    </nav>
  );
}

export function SiteChrome() {
  return (
    <>
      <header className="sticky top-3 z-40 px-4 pt-3 sm:px-6">
        <MonochromeNavbar />
      </header>
      <Toaster position="bottom-right" />
    </>
  );
}
