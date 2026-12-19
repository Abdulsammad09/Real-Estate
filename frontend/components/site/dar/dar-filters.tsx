"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSiteBase } from "@/components/site/site-path";
import { withSiteBase } from "@/lib/site-path";
import type { MetaItem } from "@/lib/search-query";

const fieldClass = "h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground";

export function DarFilters({
  cities,
  types,
  initialAreas,
  plots = false,
}: {
  cities: MetaItem[];
  types: MetaItem[];
  initialAreas: MetaItem[];
  plots?: boolean;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const siteBase = useSiteBase();
  const city = searchParams.get("city") ?? "";
  const purpose = searchParams.get("purpose") ?? "";
  const kind = searchParams.get("property_type") ?? "";
  const area = searchParams.get("area") ?? "";
  const beds = searchParams.get("bedrooms") ?? "";
  const minPrice = searchParams.get("min_price") ?? "";
  const maxPrice = searchParams.get("max_price") ?? "";
  const plotOnly = plots || searchParams.get("category") === "plot";
  const plotTypeId = types.find((item) => item.name.toLowerCase() === "plot")?.id;
  const [areas, setAreas] = useState(initialAreas);

  useEffect(() => {
    if (!city) {
      setAreas([]);
      return;
    }
    let cancelled = false;
    fetch(`/api/meta/cities/${city}/areas`)
      .then((response) => response.json())
      .then((payload: { data?: MetaItem[] }) => {
        if (!cancelled) setAreas(Array.isArray(payload.data) ? payload.data : []);
      })
      .catch(() => {
        if (!cancelled) setAreas([]);
      });
    return () => {
      cancelled = true;
    };
  }, [city]);

  function update(next: Record<string, string>) {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(next).forEach(([key, value]) => {
      if (!value) params.delete(key);
      else params.set(key, value);
    });
    params.delete("page");
    const query = params.toString();
    const path = params.get("category") === "plot" ? "/plots" : "/properties";
    router.push(`${withSiteBase(siteBase, path)}${query ? `?${query}` : ""}`);
  }

  const priceValue = minPrice || maxPrice ? `${minPrice}-${maxPrice}` : "any";
  const priceOptions =
    purpose === "rent"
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
        ];

  return (
    <div className="space-y-5">
      <div>
        <p className="mb-2 text-sm font-medium">Purpose</p>
        <div className="flex flex-wrap gap-3">
          {[
            ["", "Any"],
            ["sale", "Buy"],
            ["rent", "Rent"],
          ].map(([value, label]) => (
            <label key={label} className="flex items-center gap-2 text-sm">
              <input type="radio" name="dar-purpose" checked={purpose === value} onChange={() => update({ purpose: value })} />
              {label}
            </label>
          ))}
        </div>
      </div>
      <label className="grid gap-2 text-sm font-medium">
        City
        <select className={fieldClass} value={city || "any"} onChange={(event) => update({ city: event.target.value === "any" ? "" : event.target.value, area: "" })}>
          <option value="any">All cities</option>
          {cities.map((item) => (
            <option key={item.id} value={String(item.id)}>{item.name}</option>
          ))}
        </select>
      </label>
      <label className="grid gap-2 text-sm font-medium">
        Area
        <select className={fieldClass} value={area || "any"} disabled={!city} onChange={(event) => update({ area: event.target.value === "any" ? "" : event.target.value })}>
          <option value="any">All areas</option>
          {areas.map((item) => (
            <option key={item.id} value={String(item.id)}>{item.name}</option>
          ))}
        </select>
      </label>
      <label className="grid gap-2 text-sm font-medium">
        Property type
        <select
          className={fieldClass}
          value={plotOnly ? (plotTypeId ? String(plotTypeId) : "any") : kind || "any"}
          onChange={(event) => {
            const value = event.target.value;
            if (plotTypeId && value === String(plotTypeId)) update({ category: "plot", property_type: "" });
            else update({ category: "", property_type: value === "any" ? "" : value });
          }}
        >
          <option value="any">Any type</option>
          {types.map((item) => (
            <option key={item.id} value={String(item.id)}>{item.name}</option>
          ))}
        </select>
      </label>
      <label className="grid gap-2 text-sm font-medium">
        Price range
        <select
          className={fieldClass}
          value={priceOptions.some(([value]) => value === priceValue) ? priceValue : "any"}
          onChange={(event) => {
            const value = event.target.value;
            if (value === "any") update({ min_price: "", max_price: "" });
            else {
              const [min, max] = value.split("-");
              update({ min_price: min, max_price: max });
            }
          }}
        >
          {priceOptions.map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
      </label>
      {!plotOnly ? (
        <label className="grid gap-2 text-sm font-medium">
          Bedrooms
          <select className={fieldClass} value={beds || "any"} onChange={(event) => update({ bedrooms: event.target.value === "any" ? "" : event.target.value })}>
            <option value="any">Any</option>
            <option value="1">1+</option>
            <option value="2">2+</option>
            <option value="3">3+</option>
            <option value="4">4+</option>
            <option value="5">5+</option>
          </select>
        </label>
      ) : null}
    </div>
  );
}
