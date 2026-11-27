"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Aperture, ArrowUpRight, Menu, Moon, Sun } from "lucide-react";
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

export const REPOSITORY = "https://github.com/shixuanaa11/SKULint";

export function MonochromeNavbar() {
  const pathname = usePathname();
  const { locale } = useI18n();
  const copy = UI_COPY[locale].nav;
  const [dark, setDark] = useState(false);
  const [menu, setMenu] = useState(false);

  const navLinks = [
    { label: copy.workbench, href: "/" },
    { label: copy.rules, href: "/rules" },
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
    <nav aria-label="Main navigation" className="glass-nav h-[60px] transition-colors">
      <div className="page-container flex h-full items-center justify-between gap-4">
        <div className="flex items-center gap-8">
          <Link
            href="/"
            aria-label={copy.homeAria}
            className="flex items-center gap-2 text-[15px] font-medium tracking-[-0.02em] text-foreground transition-opacity hover:opacity-80"
          >
            <Aperture size={20} strokeWidth={1.8} />
            <span>SKULint</span>
          </Link>

          <div className="hidden items-center gap-1 md:flex">
            {navLinks.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/" || pathname === "/lint"
                  : item.href === "/rules"
                    ? pathname === "/rules"
                    : false;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "rounded-full px-3 py-1.5 text-[14px] transition-colors duration-150",
                    active
                      ? "font-medium text-foreground"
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
          <CompactLanguageButton />
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
            aria-label={copy.toggleTheme}
            aria-pressed={dark}
          >
            {dark ? <Sun size={16} /> : <Moon size={16} />}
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
                className="md:hidden"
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
      </div>
    </nav>
  );
}

export function SiteChrome() {
  return (
    <>
      <header className="sticky top-0 z-40">
        <MonochromeNavbar />
      </header>
      <Toaster position="bottom-right" />
    </>
  );
}
