import { SiteLink } from "@/components/site/site-path";
import { SiteNav } from "@/components/site/site-nav";
import type { SiteSettings } from "@/lib/site-api";

export function SiteHeader({ settings }: { settings: SiteSettings }) {
  return (
    <header className="site-header sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 text-slate-900 shadow-sm backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-3.5">
        <SiteLink href="/" className="flex items-center gap-3">
          {settings.logo_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={settings.logo_url} alt={settings.name} className="h-9 w-auto max-w-[150px] object-contain" />
          ) : (
            <span className="text-base font-semibold tracking-tight">{settings.name}</span>
          )}
          {settings.logo_url ? <span className="hidden text-base font-semibold tracking-tight sm:inline">{settings.name}</span> : null}
        </SiteLink>
        <SiteNav settings={settings} />
      </div>
    </header>
  );
}
