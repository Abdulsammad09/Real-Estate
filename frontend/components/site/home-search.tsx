"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { useSiteHref } from "@/components/site/site-path";
import { useSiteLocale } from "@/components/site/site-locale";

type City = { id: number; name: string };

export function HomeSearch() {
  const router = useRouter();
  const plotsHref = useSiteHref("/plots");
  const propertiesHref = useSiteHref("/properties");
  const { t } = useSiteLocale();
  const [purpose, setPurpose] = useState<"sale" | "rent" | "plot">("sale");
  const [cities, setCities] = useState<City[]>([]);

  useEffect(() => {
    fetch("/api/meta/cities")
      .then((response) => response.json())
      .then((payload: { data?: City[] }) => {
        setCities(Array.isArray(payload.data) ? payload.data : []);
      })
      .catch(() => setCities([]));
  }, []);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (purpose === "plot") {
      const form = new FormData(event.currentTarget);
      const params = new URLSearchParams({ category: "plot" });
      const keyword = String(form.get("q") ?? "").trim();
      const city = String(form.get("city") ?? "").trim();
      if (keyword) params.set("q", keyword);
      if (city) params.set("city", city);
      router.push(`${plotsHref}?${params.toString()}`);
      return;
    }
    const params = new URLSearchParams();
    params.set("purpose", purpose);
    const keyword = String(form.get("q") ?? "").trim();
    const city = String(form.get("city") ?? "").trim();
    if (keyword) params.set("q", keyword);
    if (city) params.set("city", city);
    router.push(`${propertiesHref}?${params.toString()}`);
  }

  return (
    <form onSubmit={onSubmit} className="home-search w-full max-w-3xl rounded-2xl border border-white/40 bg-white p-4 text-slate-900 shadow-xl">
      <div className="mb-3 flex border-b border-slate-200">
        <button
          type="button"
          onClick={() => setPurpose("sale")}
          className={`border-b-2 px-4 py-2 text-sm font-semibold ${purpose === "sale" ? "border-slate-900 text-slate-900" : "border-transparent text-slate-500"}`}
        >
          {t.buy}
        </button>
        <button
          type="button"
          onClick={() => setPurpose("rent")}
          className={`border-b-2 px-4 py-2 text-sm font-semibold ${purpose === "rent" ? "border-slate-900 text-slate-900" : "border-transparent text-slate-500"}`}
        >
          {t.rent}
        </button>
        <button
          type="button"
          onClick={() => setPurpose("plot")}
          className={`border-b-2 px-4 py-2 text-sm font-semibold ${purpose === "plot" ? "border-slate-900 text-slate-900" : "border-transparent text-slate-500"}`}
        >
          {t.plots}
        </button>
      </div>
      <div className="grid gap-2 sm:grid-cols-[1fr_10rem_auto]">
        <input
          name="q"
          placeholder={t.searchPlaceholder}
          className="h-11 rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-slate-500"
        />
        <select name="city" className="h-11 rounded-xl border border-slate-300 px-3 text-sm outline-none">
          <option value="">{t.anyCity}</option>
          {cities.map((city) => (
            <option key={city.id} value={String(city.id)}>
              {city.name}
            </option>
          ))}
        </select>
        <button type="submit" className="inline-flex h-11 items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold text-white" style={{ backgroundColor: "var(--site-primary)" }}>
          <Search className="size-4" />
          {t.search}
        </button>
      </div>
    </form>
  );
}
