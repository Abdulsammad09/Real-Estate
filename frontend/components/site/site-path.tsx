"use client";

import Link from "next/link";
import { createContext, useContext, type ComponentProps } from "react";
import { withSiteBase } from "@/lib/site-path";

const SiteBaseContext = createContext("");

export function SitePathProvider({ base, children }: { base: string; children: React.ReactNode }) {
  return <SiteBaseContext.Provider value={base}>{children}</SiteBaseContext.Provider>;
}

export function useSiteBase(): string {
  return useContext(SiteBaseContext);
}

export function useSiteHref(href: string): string {
  return withSiteBase(useSiteBase(), href);
}

export function SiteLink({ href, ...props }: ComponentProps<typeof Link>) {
  const base = useSiteBase();
  const nextHref = typeof href === "string" ? withSiteBase(base, href) : href;
  return <Link href={nextHref} {...props} />;
}
