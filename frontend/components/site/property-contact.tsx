"use client";

import { useSiteLocale } from "@/components/site/site-locale";
import { telHref, whatsappHref } from "@/lib/format";
import { siteFetch } from "@/lib/site-fetch";

type Props = {
  propertyId: number;
  agencyName: string;
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  agentName: string | null;
};

async function track(type: "whatsapp_click" | "call_click", propertyId: number) {
  await siteFetch("/api/site/track-click", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ type, property_id: propertyId }),
  }).catch(() => undefined);
}

export function PropertyContact({ propertyId, agencyName, phone, whatsapp, email, agentName }: Props) {
  const { t } = useSiteLocale();
  const whatsappLink = whatsappHref(whatsapp);
  const callLink = telHref(phone);

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{t.listingAgent}</p>
      <h2 className="mt-1 text-lg font-semibold text-slate-900">{agentName || agencyName}</h2>
      <p className="mt-1 text-sm text-slate-600">{agencyName}</p>
      <div className="mt-4 flex flex-col gap-2">
        {whatsappLink ? (
          <a
            href={whatsappLink}
            target="_blank"
            rel="noreferrer"
            onClick={() => {
              void track("whatsapp_click", propertyId);
            }}
            className="rounded-lg px-4 py-2.5 text-center text-sm font-medium text-white"
            style={{ backgroundColor: "var(--site-primary)" }}
          >
            {t.whatsapp}
          </a>
        ) : null}
        {callLink ? (
          <a
            href={callLink}
            onClick={() => {
              void track("call_click", propertyId);
            }}
            className="rounded-lg border border-slate-300 px-4 py-2.5 text-center text-sm font-medium text-slate-900"
          >
            {t.call} {phone}
          </a>
        ) : null}
        {email ? (
          <a href={`mailto:${email}`} className="text-center text-sm text-slate-700 underline">
            {email}
          </a>
        ) : null}
        {!whatsappLink && !callLink && !email ? (
          <p className="text-sm text-slate-600">Use the inquiry form and the agency will contact you.</p>
        ) : null}
      </div>
    </section>
  );
}
