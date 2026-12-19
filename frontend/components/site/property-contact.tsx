"use client";

import { telHref, whatsappHref } from "@/lib/format";

type Props = {
  propertyId: number;
  agencyName: string;
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  agentName: string | null;
};

async function track(type: "whatsapp_click" | "call_click", propertyId: number) {
  await fetch("/api/site/track-click", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ type, property_id: propertyId }),
  }).catch(() => undefined);
}

export function PropertyContact({ propertyId, agencyName, phone, whatsapp, email, agentName }: Props) {
  const whatsappLink = whatsappHref(whatsapp);
  const callLink = telHref(phone);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-900">Contact {agencyName}</h2>
      {agentName ? <p className="mt-1 text-sm text-slate-600">Listed by {agentName}</p> : null}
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
            WhatsApp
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
            Call {phone}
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
