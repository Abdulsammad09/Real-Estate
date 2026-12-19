"use client";

import { FormEvent, useState } from "react";
import { useSiteLocale } from "@/components/site/site-locale";
import { siteFetch } from "@/lib/site-fetch";

type Props = {
  propertyId: number;
  enabled: boolean;
};

export function PropertyViewingRequest({ propertyId, enabled }: Props) {
  const { t } = useSiteLocale();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [preferredAt, setPreferredAt] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!enabled) {
      return;
    }

    setPending(true);
    setError("");
    setSuccess("");

    const response = await siteFetch("/api/site/viewing-requests", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        name,
        phone,
        email: email || null,
        property_id: propertyId,
        preferred_at: preferredAt,
        message: message || null,
        website,
      }),
    });

    const payload = await response.json().catch(() => ({}));
    setPending(false);

    if (!response.ok) {
      const firstError = payload.errors ? Object.values(payload.errors as Record<string, string[]>)[0]?.[0] : null;
      setError(firstError ?? payload.message ?? "Could not send the viewing request.");
      return;
    }

    setSuccess(payload.message ?? "Viewing request sent. The agency will confirm the visit time.");
    setName("");
    setPhone("");
    setEmail("");
    setPreferredAt("");
    setMessage("");
  }

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5">
      <h2 className="text-lg font-semibold text-slate-900">{t.viewing}</h2>
      <p className="mt-1 text-sm text-slate-600">
        {enabled ? t.viewingCopy : t.viewingClosed}
      </p>

      <form onSubmit={onSubmit} className="mt-4 flex flex-col gap-3">
        <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
          {t.name}
          <input
            required
            disabled={!enabled || pending}
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900 disabled:bg-slate-100"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
          {t.phone}
          <input
            required
            disabled={!enabled || pending}
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            placeholder="03xx or +92"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900 disabled:bg-slate-100"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
          {t.email}
          <input
            type="email"
            disabled={!enabled || pending}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900 disabled:bg-slate-100"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
          {t.preferredTime}
          <input
            required
            type="datetime-local"
            disabled={!enabled || pending}
            value={preferredAt}
            onChange={(event) => setPreferredAt(event.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900 disabled:bg-slate-100"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
          {t.message}
          <textarea
            disabled={!enabled || pending}
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            rows={3}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900 disabled:bg-slate-100"
          />
        </label>
        <label className="hidden">
          Website
          <input tabIndex={-1} autoComplete="off" value={website} onChange={(event) => setWebsite(event.target.value)} />
        </label>
        {error ? <p className="text-sm text-red-700">{error}</p> : null}
        {success ? <p className="text-sm text-emerald-700">{success}</p> : null}
        <button
          type="submit"
          disabled={!enabled || pending}
          className="rounded-lg px-4 py-2.5 text-sm font-medium text-white disabled:cursor-not-allowed disabled:bg-slate-400"
          style={{ backgroundColor: enabled ? "var(--site-primary)" : undefined }}
        >
          {pending ? t.sending : t.viewing}
        </button>
      </form>
    </section>
  );
}
