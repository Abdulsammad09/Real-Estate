import { Suspense } from "react";
import { DarFilters } from "@/components/site/dar/dar-filters";
import { DarListingToolbar } from "@/components/site/dar/dar-listing-toolbar";
import { PropertyCard } from "@/components/site/property-card";
import { SiteLink } from "@/components/site/site-path";
import {
  filtersFromSearchParams,
  metaGet,
  pageHref,
  searchPublishedListings,
  type MetaItem,
} from "@/lib/property-search";
import { withSiteBase } from "@/lib/site-path";
import { getSiteBase } from "@/lib/site-path-server";
import { getSiteSettings } from "@/lib/site-api";

export async function DarListings({
  searchParams,
  plots = false,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
  plots?: boolean;
}) {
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
  const listings = payload.data ?? [];
  const currentPage = payload.meta?.current_page ?? 1;
  const lastPage = payload.meta?.last_page ?? 1;
  const total = payload.meta?.total ?? listings.length;
  const view = filters.view === "list" ? "list" : "grid";
  const siteBase = await getSiteBase();

  return (
    <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 lg:grid-cols-[260px_1fr]">
      <aside className="rounded-2xl border border-border bg-card p-5 lg:block">
        <h2 className="mb-4 text-base font-semibold">Filters</h2>
        <Suspense>
          <DarFilters cities={cities} types={types} initialAreas={areas} plots={plots || filters.category === "plot"} />
        </Suspense>
      </aside>
      <section>
        <Suspense>
          <DarListingToolbar total={total} plots={plots || filters.category === "plot"} />
        </Suspense>
        {!ok ? (
          <p className="text-sm text-red-700">{payload.message ?? "Could not load listings."}</p>
        ) : listings.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card p-10 text-center">
            <p className="font-medium">No properties match these filters.</p>
            <SiteLink href="/properties" className="mt-4 inline-flex h-10 items-center rounded-lg border border-border px-4 text-sm">
              Clear filters
            </SiteLink>
          </div>
        ) : (
          <div className={view === "list" ? "grid gap-5" : "grid gap-5 sm:grid-cols-2 lg:grid-cols-3"}>
            {listings.map((listing) => (
              <PropertyCard key={listing.id} listing={listing} layout={view} />
            ))}
          </div>
        )}
        <div className="mt-8 flex items-center justify-center gap-2">
          {currentPage > 1 ? (
            <a href={withSiteBase(siteBase, pageHref(filters, currentPage - 1))} className="inline-flex h-10 items-center rounded-lg border border-border px-4 text-sm">
              Previous
            </a>
          ) : (
            <span className="inline-flex h-10 items-center rounded-lg border border-border px-4 text-sm text-muted-foreground">Previous</span>
          )}
          <span className="px-2 text-sm text-muted-foreground">Page {currentPage} of {lastPage}</span>
          {currentPage < lastPage ? (
            <a href={withSiteBase(siteBase, pageHref(filters, currentPage + 1))} className="inline-flex h-10 items-center rounded-lg border border-border px-4 text-sm">
              Next
            </a>
          ) : (
            <span className="inline-flex h-10 items-center rounded-lg border border-border px-4 text-sm text-muted-foreground">Next</span>
          )}
        </div>
      </section>
    </div>
  );
}
