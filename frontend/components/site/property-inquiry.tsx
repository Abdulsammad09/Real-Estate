"use client";

import { FormEvent, useState } from "react";

type Props = {
  propertyId: number;
  enabled: boolean;
  status: string;
};

export function PropertyInquiry({ propertyId, enabled, status }: Props) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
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

    const response = await fetch("/api/site/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        name,
        phone,
        email: email || null,
        message: message || null,
        property_id: propertyId,
        source: "inquiry_form",
        website,
      }),
    });

    const payload = await response.json().catch(() => ({}));
    setPending(false);

    if (!response.ok) {
      const firstError = payload.errors ? Object.values(payload.errors as Record<string, string[]>)[0]?.[0] : null;
      setError(firstError ?? payload.message ?? "Could not send the inquiry.");
      return;
    }

    setSuccess(payload.message ?? "Thank you! We will contact you soon.");
    setName("");
    setPhone("");
    setEmail("");
    setMessage("");
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-900">Send an inquiry</h2>
      {enabled ? (
        <p className="mt-1 text-sm text-slate-600">Share your name and phone. The agency will contact you.</p>
      ) : (
        <p className="mt-1 text-sm text-slate-600">
          Inquiry is closed because this listing is {status === "rented" ? "rented" : "sold"}.
        </p>
      )}

      <form onSubmit={onSubmit} className="mt-4 flex flex-col gap-3">
        <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
          Name
          <input
            required
            disabled={!enabled || pending}
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900 disabled:bg-slate-100"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
          Phone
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
          Email
          <input
            type="email"
            disabled={!enabled || pending}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900 disabled:bg-slate-100"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
          Message
          <textarea
            disabled={!enabled || pending}
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            rows={4}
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
          {pending ? "Sending..." : "Send inquiry"}
        </button>
      </form>
    </section>
  );
}
