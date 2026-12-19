import { Suspense } from "react";
import { PropertyCard } from "@/components/site/property-card";
import { SaveSearchForm } from "@/components/site/save-search-form";
import { SearchFiltersForm } from "@/components/site/search-filters";
import { SearchToolbar } from "@/components/site/search-toolbar";
import {
  filtersFromSearchParams,
  metaGet,
  pageHref,
  searchPublishedListings,
  type MetaItem,
  type SearchFilters,
} from "@/lib/property-search";
import { searchMetadata } from "@/lib/seo/metadata";
import { getSiteCopy } from "@/lib/site-locale-server";
import { withSiteBase } from "@/lib/site-path";
import { getSiteBase } from "@/lib/site-path-server";
import { getSiteSettings } from "@/lib/site-api";
import { DarListings } from "@/components/site/dar/dar-listings";

export function generateMetadata() {
  return searchMetadata();
}

export async function PropertiesSearchPage({
  searchParams,
  heading,
  description,
  fullWidth = false,
  plots = false,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
  heading?: string;
  description?: string;
  fullWidth?: boolean;
  plots?: boolean;
}) {
  const t = await getSiteCopy();
  const settingsPayload = await getSiteSettings();
  if (settingsPayload.kind === "ok" && settingsPayload.data.subdomain === "dar-estates") {
    return (
      <DarListings
        plots={plots}
        searchParams={plots ? searchParams.then((params) => ({ ...params, category: params.category ?? "plot" })) : searchParams}
      />
    );
  }
  return (
    <main className="site-search mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-10">
      <div className="grid gap-2">
        <h1 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">{heading ?? (plots ? t.plotsHeading : t.propertiesHeading)}</h1>
        <p className="max-w-2xl text-sm leading-6 text-slate-600">{description ?? (plots ? t.plotsCopy : t.propertiesCopy)}</p>
      </div>
      <Suspense fallback={<p className="text-sm text-slate-600">{t.loadingProperties}</p>}>
        <SearchResults searchParams={searchParams} fullWidth={fullWidth} />
      </Suspense>
    </main>
  );
}

export default function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return <PropertiesSearchPage searchParams={searchParams} />;
}

async function SearchResults({
  searchParams,
  fullWidth = false,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
  fullWidth?: boolean;
}) {
  const t = await getSiteCopy();
  const filters = filtersFromSearchParams(await searchParams);
  const [cities, allTypes, settingsPayload] = await Promise.all([
    metaGet<MetaItem>("cities"),
    metaGet<MetaItem>("property-types"),
    getSiteSettings(),
  ]);
  const enabled = settingsPayload.kind === "ok" ? settingsPayload.data.enabled_property_type_ids ?? [] : [];
  const types = enabled.length > 0 ? allTypes.filter((type) => enabled.includes(type.id)) : allTypes;
  const selectedCity = cities.find((city) => String(city.id) === filters.city || city.slug === filters.city);
  const areas = selectedCity ? await metaGet<MetaItem>(`cities/${selectedCity.id}/areas`) : [];
  const { ok, payload } = await searchPublishedListings(filters);

  if (!ok) {
    return <p className="text-sm text-red-700">{payload.message ?? t.couldNotLoad}</p>;
  }

  const listings = payload.data ?? [];
  const currentPage = payload.meta?.current_page ?? 1;
  const lastPage = payload.meta?.last_page ?? 1;
  const total = payload.meta?.total ?? listings.length;
  const view = fullWidth || filters.view === "list" ? "list" : "grid";

  return (
    <>
      <SearchFiltersForm cities={cities} types={types} initialAreas={areas} filters={filters} />
      <SaveSearchForm filters={filters} />
      <SearchToolbar filters={filters} total={total} hideViewToggle={fullWidth} />
      {listings.length === 0 ? (
        <p className="border border-dashed border-slate-300 bg-white px-6 py-12 text-center text-sm text-slate-600">
          {t.noMatch}
        </p>
      ) : (
        <div className={view === "list" ? "grid w-full gap-4" : "grid gap-6 sm:grid-cols-2 lg:grid-cols-3"}>
          {listings.map((listing) => (
            <PropertyCard key={listing.id} listing={listing} layout={view} />
          ))}
        </div>
      )}
      {lastPage > 1 ? <Pagination filters={filters} currentPage={currentPage} lastPage={lastPage} labels={t} siteBase={await getSiteBase()} /> : null}
    </>
  );
}

function Pagination({
  filters,
  currentPage,
  lastPage,
  labels,
  siteBase,
}: {
  filters: SearchFilters;
  currentPage: number;
  lastPage: number;
  labels: Awaited<ReturnType<typeof getSiteCopy>>;
  siteBase: string;
}) {
  const previous = currentPage > 1 ? withSiteBase(siteBase, pageHref(filters, currentPage - 1)) : null;
  const next = currentPage < lastPage ? withSiteBase(siteBase, pageHref(filters, currentPage + 1)) : null;

  return (
    <div className="flex items-center justify-between gap-3">
      {previous ? (
        <a href={previous} className="text-sm font-medium text-slate-800 underline-offset-4 hover:underline">
          {labels.previous}
        </a>
      ) : (
        <span />
      )}
      <p className="text-sm text-slate-600">
        {labels.page} {currentPage} {labels.of} {lastPage}
      </p>
      {next ? (
        <a href={next} className="text-sm font-medium text-slate-800 underline-offset-4 hover:underline">
          {labels.next}
        </a>
      ) : (
        <span />
      )}
    </div>
  );
}
