"use client";

import { SiteLink } from "@/components/site/site-path";
import { Phone } from "lucide-react";
import { SavedNavLink } from "@/components/site/saved-nav-link";
import { useSiteLocale } from "@/components/site/site-locale";
import { telHref, whatsappHref } from "@/lib/format";
import type { SiteSettings } from "@/lib/site-api";

export function SiteNav({ settings }: { settings: SiteSettings }) {
  const { locale, setLocale, t } = useSiteLocale();
  const call = telHref(settings.phone);
  const whatsapp = whatsappHref(settings.whatsapp);
  const links = [
    { href: "/buy", label: t.buy },
    { href: "/rent", label: t.rent },
    { href: "/plots", label: t.plots },
    { href: "/properties", label: t.properties },
    { href: "/cities", label: t.cities },
    { href: "/blog", label: t.blog },
    { href: "/agents", label: t.agents },
    { href: "/mortgage", label: t.mortgage },
    { href: "/contact", label: t.contact },
  ];
  return (
    <nav className="flex flex-wrap items-center gap-1 text-sm font-medium text-slate-700 sm:gap-2">
      {links.map((link) => (
        <SiteLink key={link.href} href={link.href} className="rounded-full px-3 py-1.5 hover:bg-slate-100 hover:text-slate-950">
          {link.label}
        </SiteLink>
      ))}
      <span className="rounded-full px-3 py-1.5 hover:bg-slate-100">
        <SavedNavLink />
      </span>
      <button
        type="button"
        className="rounded-full px-3 py-1.5 hover:bg-slate-100"
        onClick={() => setLocale(locale === "en" ? "ur" : "en")}
      >
        {locale === "en" ? t.urdu : t.english}
      </button>
      {call ? (
        <a href={call} className="hidden items-center gap-1.5 px-2 text-slate-800 sm:inline-flex">
          <Phone className="size-4" />
          {settings.phone}
        </a>
      ) : null}
      {whatsapp ? (
        <a
          href={whatsapp}
          target="_blank"
          rel="noreferrer"
          className="rounded-full px-4 py-2 text-sm font-semibold text-white shadow-sm"
          style={{ backgroundColor: "var(--site-primary)" }}
        >
          WhatsApp
        </a>
      ) : null}
    </nav>
  );
}
