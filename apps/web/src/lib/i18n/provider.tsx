"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { MESSAGES, type Messages } from "./messages";
import { localeFromPathname, localizePath } from "./routes";
import { DEFAULT_LOCALE, type Locale } from "./types";

interface I18nContextValue {
  locale: Locale;
  setLocale: (next: Locale) => void;
  t: Messages;
  href: (path: string) => string;
}

const I18nContext = React.createContext<I18nContextValue>({
  locale: DEFAULT_LOCALE,
  setLocale: () => {},
  t: MESSAGES[DEFAULT_LOCALE],
  href: (path) => path,
});

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const locale = localeFromPathname(pathname);

  React.useEffect(() => {
    document.documentElement.lang = locale === "zh" ? "zh-CN" : "en";
  }, [locale]);

  const setLocale = React.useCallback(
    (next: Locale) => {
      if (next === locale) return;
      const target = localizePath(pathname || "/", next);
      router.push(target);
    },
    [locale, pathname, router],
  );

  const href = React.useCallback(
    (path: string) => localizePath(path, locale),
    [locale],
  );

  const value = React.useMemo<I18nContextValue>(
    () => ({
      locale,
      setLocale,
      t: MESSAGES[locale],
      href,
    }),
    [locale, setLocale, href],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  return React.useContext(I18nContext);
}
