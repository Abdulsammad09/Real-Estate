"use client";

import { FormEvent, useState } from "react";
import { useSiteLocale } from "@/components/site/site-locale";
import { siteFetch } from "@/lib/site-fetch";
import type { SearchFilters } from "@/lib/search-query";
import { API_FILTER_KEYS } from "@/lib/search-query";

export function SaveSearchForm({ filters }: { filters: SearchFilters }) {
  const { t } = useSiteLocale();
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError("");
    setSuccess("");

    const payloadFilters: Record<string, string> = {};
    for (const key of API_FILTER_KEYS) {
      if (key === "sort" || key === "page") {
        continue;
      }
      const value = filters[key];
      if (value) {
        payloadFilters[key] = value;
      }
    }

    const response = await siteFetch("/api/site/saved-searches", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        email,
        website,
        filters: payloadFilters,
      }),
    });
    const payload = await response.json().catch(() => ({}));
    setPending(false);

    if (!response.ok) {
      const firstError = payload.errors ? Object.values(payload.errors as Record<string, string[]>)[0]?.[0] : null;
      setError(firstError ?? payload.message ?? "Could not save this search.");
      return;
    }

    setSuccess(payload.message ?? "Saved search alerts are on.");
    setEmail("");
  }

  return (
    <section className="save-search rounded-xl border border-slate-200 bg-white p-5">
      <h2 className="text-lg font-semibold text-slate-900">{t.saveSearch}</h2>
      <p className="mt-1 text-sm text-slate-600">
        {t.saveSearchCopy}
      </p>
      <form onSubmit={onSubmit} className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
        <label className="flex min-w-0 flex-1 flex-col gap-1 text-sm font-medium text-slate-800">
          {t.email}
          <input
            required
            type="email"
            disabled={pending}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
          />
        </label>
        <input
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(event) => setWebsite(event.target.value)}
          className="hidden"
          aria-hidden="true"
        />
        <button
          type="submit"
          disabled={pending}
          className="rounded-md px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
          style={{ backgroundColor: "var(--site-primary)" }}
        >
          {pending ? t.sending : t.saveSearchButton}
        </button>
      </form>
      {error ? <p className="mt-3 text-sm text-red-700">{error}</p> : null}
      {success ? <p className="mt-3 text-sm text-slate-700">{success}</p> : null}
    </section>
  );
}
