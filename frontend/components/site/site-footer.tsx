import { telHref, whatsappHref } from "@/lib/format";
import type { SiteSettings } from "@/lib/site-api";

export function SiteFooter({ settings }: { settings: SiteSettings }) {
  const call = telHref(settings.phone);
  const whatsapp = whatsappHref(settings.whatsapp);

  return (
    <footer className="mt-auto text-white" style={{ backgroundColor: "var(--site-secondary)" }}>
      <div className="mx-auto grid w-full max-w-6xl gap-6 px-4 py-10 sm:grid-cols-2">
        <div>
          <p className="text-lg font-semibold">{settings.name}</p>
          {settings.address ? <p className="mt-2 text-sm text-white/80">{settings.address}</p> : null}
          {settings.email ? <p className="mt-1 text-sm text-white/80">{settings.email}</p> : null}
        </div>
        <div className="space-y-2 text-sm">
          {call ? (
            <p>
              Phone:{" "}
              <a href={call} className="underline">
                {settings.phone}
              </a>
            </p>
          ) : null}
          {whatsapp ? (
            <p>
              WhatsApp:{" "}
              <a href={whatsapp} target="_blank" rel="noreferrer" className="underline">
                {settings.whatsapp}
              </a>
            </p>
          ) : null}
          <div className="flex gap-4 pt-2">
            {settings.facebook ? (
              <a href={settings.facebook} target="_blank" rel="noreferrer" className="underline">
                Facebook
              </a>
            ) : null}
            {settings.instagram ? (
              <a href={settings.instagram} target="_blank" rel="noreferrer" className="underline">
                Instagram
              </a>
            ) : null}
          </div>
        </div>
      </div>
      {settings.show_powered_by ? (
        <p className="border-t border-white/10 px-4 py-4 text-center text-xs text-white/70">Powered by Real Estate SaaS</p>
      ) : null}
    </footer>
  );
}
