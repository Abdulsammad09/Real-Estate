"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { useSiteBase } from "@/components/site/site-path";
import { withSiteBase } from "@/lib/site-path";
import type { MetaItem } from "@/lib/search-query";

const fieldClass =
  "h-11 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none focus:border-ring";

const tabs = [
  { id: "buy", label: "Buy" },
  { id: "rent", label: "Rent" },
  { id: "plots", label: "Plots" },
] as const;

export function DarSearch({ cities, types }: { cities: MetaItem[]; types: MetaItem[] }) {
  const router = useRouter();
  const siteBase = useSiteBase();
  const [tab, setTab] = useState<(typeof tabs)[number]["id"]>("buy");
  const [city, setCity] = useState("any");
  const [area, setArea] = useState("any");
  const [kind, setKind] = useState("any");
  const [price, setPrice] = useState("any");
  const [beds, setBeds] = useState("any");
  const [q, setQ] = useState("");
  const [areas, setAreas] = useState<MetaItem[]>([]);
  const isPlot = tab === "plots";

  useEffect(() => {
    if (city === "any") {
      setAreas([]);
      return;
    }
    let cancelled = false;
    fetch(`/api/meta/cities/${city}/areas`)
      .then((response) => response.json())
      .then((payload: { data?: MetaItem[] }) => {
        if (!cancelled) {
          setAreas(Array.isArray(payload.data) ? payload.data : []);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setAreas([]);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [city]);

  const priceOptions = useMemo(
    () =>
      tab === "rent"
        ? [
            ["any", "Any price"],
            ["0-50000", "Under PKR 50,000"],
            ["50000-100000", "PKR 50,000 – 1 Lakh"],
            ["100000-200000", "1 – 2 Lakh"],
            ["200000-", "2 Lakh+"],
          ]
        : [
            ["any", "Any price"],
            ["0-5000000", "Under 50 Lakh"],
            ["5000000-10000000", "50 Lakh – 1 Crore"],
            ["10000000-30000000", "1 – 3 Crore"],
            ["30000000-80000000", "3 – 8 Crore"],
            ["80000000-", "8 Crore+"],
          ],
    [tab],
  );

  function submit() {
    const params = new URLSearchParams();
    if (tab === "buy") params.set("purpose", "sale");
    if (tab === "rent") params.set("purpose", "rent");
    if (tab === "plots") params.set("category", "plot");
    if (!isPlot && kind !== "any") params.set("property_type", kind);
    if (city !== "any") params.set("city", city);
    if (area !== "any") params.set("area", area);
    if (beds !== "any" && !isPlot) params.set("bedrooms", beds);
    if (q.trim()) params.set("q", q.trim());
    if (price !== "any") {
      const [min, max] = price.split("-");
      if (min) params.set("min_price", min);
      if (max) params.set("max_price", max);
    }
    const path = tab === "plots" ? "/plots" : "/properties";
    const query = params.toString();
    router.push(`${withSiteBase(siteBase, path)}${query ? `?${query}` : ""}`);
  }

  return (
    <div className="rounded-2xl bg-card/95 p-3 shadow-xl ring-1 ring-border backdrop-blur">
      <div className="mb-3 flex gap-1 rounded-xl bg-muted p-1">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setTab(item.id);
              setPrice("any");
              if (item.id === "plots") setKind("any");
            }}
            className={`flex-1 rounded-lg px-3 py-2 text-sm font-medium transition ${
              tab === item.id ? "bg-primary text-primary-foreground shadow-sm" : "text-foreground/70 hover:text-primary"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-6">
        <input
          value={q}
          onChange={(event) => setQ(event.target.value)}
          placeholder="Area, society or keyword"
          className={`${fieldClass} lg:col-span-2`}
        />
        <select
          value={city}
          onChange={(event) => {
            setCity(event.target.value);
            setArea("any");
          }}
          className={fieldClass}
          aria-label="City"
        >
          <option value="any">All cities</option>
          {cities.map((item) => (
            <option key={item.id} value={String(item.id)}>
              {item.name}
            </option>
          ))}
        </select>
        <select value={area} onChange={(event) => setArea(event.target.value)} disabled={city === "any"} className={fieldClass} aria-label="Area">
          <option value="any">All areas</option>
          {areas.map((item) => (
            <option key={item.id} value={String(item.id)}>
              {item.name}
            </option>
          ))}
        </select>
        {!isPlot ? (
          <select value={kind} onChange={(event) => setKind(event.target.value)} className={fieldClass} aria-label="Property type">
            <option value="any">Any type</option>
            {types.map((item) => (
              <option key={item.id} value={String(item.id)}>
                {item.name}
              </option>
            ))}
          </select>
        ) : (
          <div className="flex h-11 items-center rounded-lg border border-input px-3 text-sm text-muted-foreground">Plots only</div>
        )}
        <select value={price} onChange={(event) => setPrice(event.target.value)} className={fieldClass} aria-label="Price">
          {priceOptions.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-2 flex flex-col gap-2 sm:flex-row">
        {!isPlot ? (
          <select value={beds} onChange={(event) => setBeds(event.target.value)} className={`${fieldClass} sm:w-40`} aria-label="Bedrooms">
            <option value="any">Any beds</option>
            <option value="1">1+</option>
            <option value="2">2+</option>
            <option value="3">3+</option>
            <option value="4">4+</option>
            <option value="5">5+</option>
          </select>
        ) : null}
        <button type="button" onClick={submit} className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-primary text-sm font-medium text-primary-foreground">
          <Search className="size-4" />
          Search properties
        </button>
      </div>
    </div>
  );
}
