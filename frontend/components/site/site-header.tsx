import Link from "next/link";
import { telHref, whatsappHref } from "@/lib/format";
import type { SiteSettings } from "@/lib/site-api";

export function SiteHeader({ settings }: { settings: SiteSettings }) {
  const call = telHref(settings.phone);
  const whatsapp = whatsappHref(settings.whatsapp);

  return (
    <header className="border-b border-white/10 text-white" style={{ backgroundColor: "var(--site-secondary)" }}>
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4">
        <Link href="/" className="flex items-center gap-3">
          {settings.logo_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={settings.logo_url} alt={settings.name} className="h-10 w-auto max-w-[160px] object-contain" />
          ) : (
            <span className="text-lg font-semibold">{settings.name}</span>
          )}
          {settings.logo_url ? <span className="hidden text-lg font-semibold sm:inline">{settings.name}</span> : null}
        </Link>
        <nav className="flex flex-wrap items-center gap-4 text-sm">
          <Link href="/" className="hover:underline">
            Home
          </Link>
          <Link href="/properties" className="hover:underline">
            Properties
          </Link>
          {call ? (
            <a href={call} className="rounded-full bg-white/10 px-3 py-1.5 font-medium hover:bg-white/20">
              Call {settings.phone}
            </a>
          ) : null}
          {whatsapp ? (
            <a
              href={whatsapp}
              target="_blank"
              rel="noreferrer"
              className="rounded-full px-3 py-1.5 font-medium text-white"
              style={{ backgroundColor: "var(--site-primary)" }}
            >
              WhatsApp
            </a>
          ) : null}
        </nav>
      </div>
    </header>
  );
}
