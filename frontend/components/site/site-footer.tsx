import { SiteLink } from "@/components/site/site-path";
import { getSiteCopy } from "@/lib/site-locale-server";
import { telHref, whatsappHref } from "@/lib/format";
import type { SiteSettings } from "@/lib/site-api";

export async function SiteFooter({ settings }: { settings: SiteSettings }) {
  const t = await getSiteCopy();
  const call = telHref(settings.phone);
  const whatsapp = whatsappHref(settings.whatsapp);

  return (
    <footer className="site-footer mt-auto border-t border-slate-200 bg-slate-950 text-slate-300">
      <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-12 sm:grid-cols-3">
        <div>
          <p className="text-lg font-semibold text-white">{settings.name}</p>
          {settings.address ? <p className="mt-3 text-sm leading-6">{settings.address}</p> : null}
          {settings.email ? <p className="mt-1 text-sm">{settings.email}</p> : null}
        </div>
        <div className="space-y-2 text-sm">
          <p className="font-semibold text-white">{t.listings}</p>
          <p><SiteLink href="/buy" className="hover:text-white hover:underline">{t.homesForSale}</SiteLink></p>
          <p><SiteLink href="/rent" className="hover:text-white hover:underline">{t.homesForRent}</SiteLink></p>
          <p><SiteLink href="/plots" className="hover:text-white hover:underline">{t.plotsAndLand}</SiteLink></p>
          <p><SiteLink href="/properties" className="hover:text-white hover:underline">{t.allProperties}</SiteLink></p>
          <p><SiteLink href="/cities" className="hover:text-white hover:underline">{t.cities}</SiteLink></p>
          <p><SiteLink href="/blog" className="hover:text-white hover:underline">{t.blog}</SiteLink></p>
          <p><SiteLink href="/saved" className="hover:text-white hover:underline">{t.savedListings}</SiteLink></p>
          <p><SiteLink href="/#calculator" className="hover:text-white hover:underline">{t.marlaCalculator}</SiteLink></p>
        </div>
        <div className="space-y-2 text-sm">
          <p className="font-semibold text-white">{t.contact}</p>
          {call ? (
            <p>
              <a href={call} className="hover:text-white hover:underline">{settings.phone}</a>
            </p>
          ) : null}
          {whatsapp ? (
            <p>
              <a href={whatsapp} target="_blank" rel="noreferrer" className="hover:text-white hover:underline">WhatsApp {settings.whatsapp}</a>
            </p>
          ) : null}
          <div className="flex gap-4 pt-1">
            {settings.facebook ? (
              <a href={settings.facebook} target="_blank" rel="noreferrer" className="hover:text-white hover:underline">Facebook</a>
            ) : null}
            {settings.instagram ? (
              <a href={settings.instagram} target="_blank" rel="noreferrer" className="hover:text-white hover:underline">Instagram</a>
            ) : null}
          </div>
        </div>
      </div>
      {settings.show_powered_by ? (
        <p className="border-t border-white/10 px-4 py-4 text-center text-xs text-slate-400">{t.poweredBy}</p>
      ) : null}
    </footer>
  );
}
