"use client";

import { FormEvent, useState } from "react";
import { useSiteLocale } from "@/components/site/site-locale";
import { siteFetch } from "@/lib/site-fetch";

export function PropertyReviewForm({ slug }: { slug: string }) {
  const { t } = useSiteLocale();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [rating, setRating] = useState("5");
  const [body, setBody] = useState("");
  const [website, setWebsite] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setMessage("");
    const response = await siteFetch(`/api/site/properties/${encodeURIComponent(slug)}/reviews`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ name, phone: phone || null, rating: Number(rating), body, website }),
    });
    const payload = await response.json();
    if (!response.ok) {
      setError(payload.message ?? Object.values(payload.errors ?? {}).flat().join(" ") ?? "Could not send the review.");
      return;
    }
    setMessage(payload.message ?? "Review submitted.");
    setBody("");
  }

  return (
    <form onSubmit={onSubmit} className="mt-4 grid gap-3">
      <input className="h-10 rounded-lg border px-3 text-sm" placeholder={t.yourName} value={name} onChange={(event) => setName(event.target.value)} required />
      <input className="h-10 rounded-lg border px-3 text-sm" placeholder={t.phone} value={phone} onChange={(event) => setPhone(event.target.value)} />
      <select className="h-10 rounded-lg border px-3 text-sm" value={rating} onChange={(event) => setRating(event.target.value)}>
        {[5, 4, 3, 2, 1].map((value) => (
          <option key={value} value={value}>{value} {t.stars}</option>
        ))}
      </select>
      <textarea className="min-h-24 rounded-lg border px-3 py-2 text-sm" placeholder={t.reviews} value={body} onChange={(event) => setBody(event.target.value)} required />
      <input className="hidden" tabIndex={-1} autoComplete="off" value={website} onChange={(event) => setWebsite(event.target.value)} />
      <button type="submit" className="h-10 rounded-full bg-slate-900 text-sm font-semibold text-white">{t.sendReview}</button>
      {error ? <p className="text-sm text-red-700">{error}</p> : null}
      {message ? <p className="text-sm text-slate-700">{message}</p> : null}
    </form>
  );
}
