"use client";

import { FormEvent, useState } from "react";
import { useSiteLocale } from "@/components/site/site-locale";
import { siteFetch } from "@/lib/site-fetch";

export function ContactForm() {
  const { t } = useSiteLocale();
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
    setPending(true);
    setError("");
    setSuccess("");

    const response = await siteFetch("/api/site/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        name,
        phone,
        email: email || null,
        message: message || null,
        source: "contact_page",
        website,
      }),
    });

    const payload = await response.json().catch(() => ({}));
    setPending(false);

    if (!response.ok) {
      const firstError = payload.errors ? Object.values(payload.errors as Record<string, string[]>)[0]?.[0] : null;
      setError(firstError ?? payload.message ?? "Could not send the message.");
      return;
    }

    setSuccess(payload.message ?? "Thank you! We will contact you soon.");
    setName("");
    setPhone("");
    setEmail("");
    setMessage("");
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3 border border-slate-200 bg-white p-5">
      <h2 className="text-lg font-semibold text-stone-900">{t.sendMessage}</h2>
      <label className="flex flex-col gap-1 text-sm font-medium text-stone-800">
        {t.name}
        <input
          required
          disabled={pending}
          value={name}
          onChange={(event) => setName(event.target.value)}
          className="rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none focus:border-stone-900"
        />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium text-stone-800">
        {t.phone}
        <input
          required
          disabled={pending}
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          placeholder="03xx or +92"
          className="rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none focus:border-stone-900"
        />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium text-stone-800">
        {t.email}
        <input
          type="email"
          disabled={pending}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none focus:border-stone-900"
        />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium text-stone-800">
        {t.message}
        <textarea
          disabled={pending}
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          rows={4}
          className="rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none focus:border-stone-900"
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
        disabled={pending}
        className="rounded-lg bg-stone-900 px-4 py-2.5 text-sm font-medium text-white disabled:bg-stone-400"
      >
        {pending ? t.sending : t.sendMessage}
      </button>
    </form>
  );
}
