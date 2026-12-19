"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { siteCopy, type SiteLocale } from "@/lib/site-copy";

const LocaleContext = createContext<{
  locale: SiteLocale;
  setLocale: (locale: SiteLocale) => void;
  t: ReturnType<typeof siteCopy>;
}>({
  locale: "en",
  setLocale: () => undefined,
  t: siteCopy("en"),
});

export function SiteLocaleProvider({
  children,
  initialLocale = "en",
}: {
  children: ReactNode;
  initialLocale?: SiteLocale;
}) {
  const router = useRouter();
  const [locale, setLocaleState] = useState<SiteLocale>(initialLocale);

  useEffect(() => {
    const saved = window.localStorage.getItem("agency-locale");
    const next = saved === "ur" || saved === "en" ? saved : initialLocale;
    setLocaleState(next);
    document.cookie = `agency-locale=${next}; path=/; max-age=31536000`;
    document.documentElement.lang = next === "ur" ? "ur" : "en";
    document.documentElement.dir = next === "ur" ? "rtl" : "ltr";
    if (next !== initialLocale) {
      router.refresh();
    }
  }, [initialLocale, router]);

  function setLocale(next: SiteLocale) {
    setLocaleState(next);
    window.localStorage.setItem("agency-locale", next);
    document.cookie = `agency-locale=${next}; path=/; max-age=31536000`;
    document.documentElement.lang = next === "ur" ? "ur" : "en";
    document.documentElement.dir = next === "ur" ? "rtl" : "ltr";
    router.refresh();
  }

  const value = useMemo(() => ({ locale, setLocale, t: siteCopy(locale) }), [locale]);

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useSiteLocale() {
  return useContext(LocaleContext);
}
