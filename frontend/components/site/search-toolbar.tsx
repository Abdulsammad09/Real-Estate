"use client";

import { useRouter } from "next/navigation";
import { useSiteBase } from "@/components/site/site-path";
import { withSiteBase } from "@/lib/site-path";
import { useSiteLocale } from "@/components/site/site-locale";
import { filtersHref, type SearchFilters } from "@/lib/search-query";

export function SearchToolbar({
  filters,
  total,
  hideViewToggle = false,
}: {
  filters: SearchFilters;
  total: number;
  hideViewToggle?: boolean;
}) {
  const router = useRouter();
  const siteBase = useSiteBase();
  const { t } = useSiteLocale();
  const view = filters.view === "list" ? "list" : "grid";

  function update(next: Partial<SearchFilters>) {
    router.push(withSiteBase(siteBase, filtersHref({ ...filters, ...next, page: undefined })));
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-slate-600">
        {total} {total === 1 ? t.publishedOne : t.publishedMany}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-2 text-sm text-slate-700">
          {t.sort}
          <select
            className="h-9 rounded-lg border border-slate-300 bg-white px-2 text-sm"
            value={filters.sort ?? "newest"}
            onChange={(event) => update({ sort: event.target.value === "newest" ? undefined : event.target.value })}
          >
            <option value="newest">{t.newest}</option>
            <option value="price_asc">{t.priceAsc}</option>
            <option value="price_desc">{t.priceDesc}</option>
          </select>
        </label>
        {hideViewToggle ? null : (
          <div className="flex rounded-lg border border-slate-300 bg-white p-0.5">
            <button
              type="button"
              className={`rounded-md px-3 py-1.5 text-sm ${view === "grid" ? "bg-slate-900 text-white" : "text-slate-700"}`}
              onClick={() => update({ view: undefined })}
            >
              {t.grid}
            </button>
            <button
              type="button"
              className={`rounded-md px-3 py-1.5 text-sm ${view === "list" ? "bg-slate-900 text-white" : "text-slate-700"}`}
              onClick={() => update({ view: "list" })}
            >
              {t.list}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
