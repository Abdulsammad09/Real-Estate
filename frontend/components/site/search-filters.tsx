"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSiteBase } from "@/components/site/site-path";
import { useSiteLocale } from "@/components/site/site-locale";
import { withSiteBase } from "@/lib/site-path";
import type { MetaItem, SearchFilters } from "@/lib/search-query";

const fieldClass =
  "h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-slate-500";

export function SearchFiltersForm({
  cities,
  types,
  initialAreas,
  filters,
}: {
  cities: MetaItem[];
  types: MetaItem[];
  initialAreas: MetaItem[];
  filters: SearchFilters;
}) {
  const router = useRouter();
  const siteBase = useSiteBase();
  const { t } = useSiteLocale();
  const [city, setCity] = useState(filters.city ?? "");
  const [area, setArea] = useState(filters.area ?? "");
  const [areas, setAreas] = useState<MetaItem[]>(initialAreas);
  const [more, setMore] = useState(Boolean(filters.min_area || filters.max_area || filters.furnished || filters.bathrooms));
  const [purpose, setPurpose] = useState(filters.purpose ?? "");

  useEffect(() => {
    setCity(filters.city ?? "");
    setArea(filters.area ?? "");
    setPurpose(filters.purpose ?? "");
  }, [filters.city, filters.area, filters.purpose]);

  useEffect(() => {
    if (!city) {
      setAreas([]);
      return;
    }

    const selected = cities.find((item) => String(item.id) === city || item.slug === city);
    if (!selected) {
      setAreas([]);
      return;
    }

    let cancelled = false;
    fetch(`/api/meta/cities/${selected.id}/areas`)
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
  }, [city, cities]);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const params = new URLSearchParams();
    for (const [key, value] of form.entries()) {
      const text = String(value).trim();
      if (text !== "") {
        params.set(key, text);
      }
    }
    if (filters.view) {
      params.set("view", filters.view);
    }
    if (filters.sort && !params.get("sort")) {
      params.set("sort", filters.sort);
    }
    const query = params.toString();
    const base = withSiteBase(siteBase, params.get("category") === "plot" ? "/plots" : "/properties");
    router.push(query ? `${base}?${query}` : base);
  }

  return (
    <form
      action={withSiteBase(siteBase, "/properties")}
      method="get"
      onSubmit={onSubmit}
      className="search-filters grid gap-4 border border-slate-200 bg-white p-4 md:grid-cols-2 lg:grid-cols-4"
    >
      <div className="flex flex-wrap gap-2 md:col-span-2 lg:col-span-4">
        {[
          ["", t.all],
          ["sale", t.buy],
          ["rent", t.rent],
        ].map(([value, label]) => (
          <label
            key={label}
            className={`cursor-pointer border px-4 py-1.5 text-sm font-semibold ${
              purpose === value ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-700"
            }`}
          >
            <input
              type="radio"
              name="purpose"
              value={value}
              checked={purpose === value}
              onChange={() => setPurpose(value)}
              className="sr-only"
            />
            {label}
          </label>
        ))}
      </div>
      <label className="grid gap-1.5 text-sm font-medium text-slate-700 md:col-span-2">
        {t.keyword}
        <input
          name="q"
          defaultValue={filters.q ?? ""}
          placeholder={t.keywordPlaceholder}
          className={fieldClass}
        />
      </label>
      <label className="grid gap-1.5 text-sm font-medium text-slate-700">
        {t.city}
        <select
          name="city"
          className={fieldClass}
          value={city}
          onChange={(event) => {
            setCity(event.target.value);
            setArea("");
          }}
        >
          <option value="">{t.anyCity}</option>
          {cities.map((item) => (
            <option key={item.id} value={String(item.id)}>
              {item.name}
            </option>
          ))}
        </select>
      </label>
      <label className="grid gap-1.5 text-sm font-medium text-slate-700">
        {t.area}
        <select
          name="area"
          className={fieldClass}
          value={area}
          onChange={(event) => setArea(event.target.value)}
          disabled={!city}
        >
          <option value="">{t.anyArea}</option>
          {areas.map((item) => (
            <option key={item.id} value={String(item.id)}>
              {item.name}
            </option>
          ))}
        </select>
      </label>
      <label className="grid gap-1.5 text-sm font-medium text-slate-700">
        {t.category}
        <select name="category" className={fieldClass} defaultValue={filters.category ?? ""}>
          <option value="">{t.anyCategory}</option>
          <option value="residential">{t.residential}</option>
          <option value="commercial">{t.commercial}</option>
          <option value="plot">{t.plotAndLand}</option>
        </select>
      </label>
      {filters.category === "plot" ? (
        <label className="flex items-center gap-2 self-end text-sm font-medium text-slate-700">
          <input type="checkbox" name="corner" value="1" defaultChecked={filters.corner === "1"} />
          {t.cornerOnly}
        </label>
      ) : null}
      <label className="grid gap-1.5 text-sm font-medium text-slate-700">
        {t.propertyType}
        <select name="property_type" className={fieldClass} defaultValue={filters.property_type ?? ""}>
          <option value="">{t.anyType}</option>
          {types.map((item) => (
            <option key={item.id} value={String(item.id)}>
              {item.name}
            </option>
          ))}
        </select>
      </label>
      <label className="grid gap-1.5 text-sm font-medium text-slate-700">
        {t.bedrooms}
        <select name="bedrooms" className={fieldClass} defaultValue={filters.bedrooms ?? ""}>
          <option value="">{t.any}</option>
          <option value="1">1+</option>
          <option value="2">2+</option>
          <option value="3">3+</option>
          <option value="4">4+</option>
          <option value="5">5+</option>
        </select>
      </label>
      <label className="grid gap-1.5 text-sm font-medium text-slate-700">
        {t.bathrooms}
        <select name="bathrooms" className={fieldClass} defaultValue={filters.bathrooms ?? ""}>
          <option value="">{t.any}</option>
          <option value="1">1+</option>
          <option value="2">2+</option>
          <option value="3">3+</option>
          <option value="4">4+</option>
        </select>
      </label>
      <label className="grid gap-1.5 text-sm font-medium text-slate-700">
        {t.minPrice}
        <input
          name="min_price"
          type="number"
          min={0}
          step={1}
          defaultValue={filters.min_price ?? ""}
          placeholder="0"
          className={fieldClass}
        />
      </label>
      <label className="grid gap-1.5 text-sm font-medium text-slate-700">
        {t.maxPrice}
        <input
          name="max_price"
          type="number"
          min={0}
          step={1}
          defaultValue={filters.max_price ?? ""}
          placeholder={t.any}
          className={fieldClass}
        />
      </label>
      <div className="md:col-span-2 lg:col-span-4">
        <button type="button" className="text-sm font-medium text-slate-700 underline-offset-4 hover:underline" onClick={() => setMore((open) => !open)}>
          {more ? t.hideFilters : t.moreFilters}
        </button>
      </div>
      {more ? (
        <>
          <label className="grid gap-1.5 text-sm font-medium text-slate-700">
            {t.minArea}
            <input
              name="min_area"
              type="number"
              min={0}
              step="0.01"
              defaultValue={filters.min_area ?? ""}
              placeholder="Min"
              className={fieldClass}
            />
          </label>
          <label className="grid gap-1.5 text-sm font-medium text-slate-700">
            {t.maxArea}
            <input
              name="max_area"
              type="number"
              min={0}
              step="0.01"
              defaultValue={filters.max_area ?? ""}
              placeholder="Max"
              className={fieldClass}
            />
          </label>
          <label className="grid gap-1.5 text-sm font-medium text-slate-700">
            {t.areaUnit}
            <select name="area_unit" className={fieldClass} defaultValue={filters.area_unit ?? "marla"}>
              <option value="marla">Marla</option>
              <option value="kanal">Kanal</option>
              <option value="sqft">Sq ft</option>
              <option value="sqyd">Sq yd</option>
            </select>
          </label>
          <label className="grid gap-1.5 text-sm font-medium text-slate-700">
            {t.furnished}
            <select name="furnished" className={fieldClass} defaultValue={filters.furnished ?? ""}>
              <option value="">{t.any}</option>
              <option value="none">{t.none}</option>
              <option value="semi">{t.semi}</option>
              <option value="full">{t.full}</option>
            </select>
          </label>
        </>
      ) : null}
      <div className="flex items-end gap-2 md:col-span-2 lg:col-span-3">
        <button
          type="submit"
          className="inline-flex h-10 items-center rounded-lg px-4 text-sm font-semibold text-white"
          style={{ backgroundColor: "var(--site-primary)" }}
        >
          {t.search}
        </button>
        <a
          href={withSiteBase(siteBase, "/properties")}
          className="inline-flex h-10 items-center rounded-lg border border-slate-300 px-4 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          {t.reset}
        </a>
      </div>
    </form>
  );
}
