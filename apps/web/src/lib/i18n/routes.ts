import type { Locale } from "./types";

export function localeFromPathname(pathname: string | null | undefined): Locale {
  if (!pathname) return "en";
  return pathname === "/zh" || pathname.startsWith("/zh/") ? "zh" : "en";
}

export function stripLocalePrefix(pathname: string): string {
  if (pathname === "/zh") return "/";
  if (pathname.startsWith("/zh/")) return pathname.slice(3) || "/";
  return pathname || "/";
}

export function localizePath(path: string, locale: Locale): string {
  const clean = stripLocalePrefix(path.startsWith("/") ? path : `/${path}`);
  if (locale === "zh") {
    return clean === "/" ? "/zh" : `/zh${clean}`;
  }
  return clean;
}
