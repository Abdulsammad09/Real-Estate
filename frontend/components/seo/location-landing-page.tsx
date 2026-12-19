import type { Metadata } from "next";
import { headers } from "next/headers";
import { SiteLink } from "@/components/site/site-path";
import { notFound } from "next/navigation";
import { PropertyCard } from "@/components/site/property-card";
import { laravelUrl } from "@/lib/session";
import { tenantMetadata } from "@/lib/seo/metadata";
import { classifyHost, requestHost } from "@/lib/seo/host";
import type { SiteListing } from "@/lib/site-api";
import { getSiteCopy } from "@/lib/site-locale-server";

type LocationArea = {
  id: number;
  name: string;
  slug: string;
  listings_count: number;
};

type LocationCity = {
  id: number;
  name: string;
  slug: string;
  listings_count: number;
  areas: LocationArea[];
};

type SearchResponse = {
  data?: SiteListing[];
  meta?: { total?: number };
  message?: string;
};

export async function locationMetadata(citySlug: string, areaSlug?: string): Promise<Metadata> {
  const location = areaSlug
    ? await fetchArea(citySlug, areaSlug)
    : await fetchCity(citySlug);

  if (!location) {
    return tenantMetadata({
      title: "Location not found",
      path: areaSlug ? `/city/${citySlug}/${areaSlug}` : `/city/${citySlug}`,
      noindex: true,
    });
  }

  if ("area" in location) {
    return tenantMetadata({
      title: `Properties in ${location.area.name}, ${location.city.name}`,
      description: `Published listings in ${location.area.name}, ${location.city.name}.`,
      path: `/city/${location.city.slug}/${location.area.slug}`,
    });
  }

  return tenantMetadata({
    title: `Properties in ${location.name}`,
    description: `Published listings in ${location.name}.`,
    path: `/city/${location.slug}`,
  });
}

export async function CitiesIndexPage() {
  const host = requestHost(await headers());
  if (classifyHost(host) !== "tenant") {
    notFound();
  }

  const t = await getSiteCopy();
  const response = await fetch(laravelUrl("/api/v1/site/locations"), {
    headers: { Accept: "application/json", "X-Tenant-Host": host },
    cache: "no-store",
  });
  const payload = (await response.json().catch(() => ({}))) as { data?: LocationCity[]; message?: string };
  const cities = payload.data ?? [];

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8">
      <div className="grid gap-2">
        <h1 className="text-3xl font-semibold text-slate-900">{t.citiesHeading}</h1>
        <p className="text-sm text-slate-600">{t.citiesCopy}</p>
      </div>
      {!response.ok ? (
        <p className="text-sm text-destructive">{payload.message ?? t.couldNotLoad}</p>
      ) : cities.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">{t.noMatch}</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {cities.map((city) => (
            <section key={city.id} className="rounded-2xl border border-slate-200 bg-white p-5">
              <SiteLink href={`/city/${city.slug}`} className="text-xl font-semibold text-slate-900 hover:underline">
                {city.name}
              </SiteLink>
              <p className="mt-1 text-sm text-slate-500">
                {city.listings_count} {city.listings_count === 1 ? t.publishedOne : t.publishedMany}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {city.areas.map((area) => (
                  <SiteLink
                    key={area.id}
                    href={`/city/${city.slug}/${area.slug}`}
                    className="rounded-full border border-slate-200 px-3 py-1 text-sm text-slate-700 hover:bg-slate-50"
                  >
                    {area.name}
                  </SiteLink>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </main>
  );
}

export async function LocationLandingPage({ citySlug, areaSlug }: { citySlug: string; areaSlug?: string }) {
  const host = requestHost(await headers());
  if (classifyHost(host) !== "tenant") {
    notFound();
  }

  const location = areaSlug ? await fetchArea(citySlug, areaSlug) : await fetchCity(citySlug);
  if (!location) {
    notFound();
  }

  const query = new URLSearchParams({ per_page: "48", city: citySlug });
  if (areaSlug) {
    query.set("area", areaSlug);
  }

  const response = await fetch(laravelUrl(`/api/v1/site/properties?${query.toString()}`), {
    headers: { Accept: "application/json", "X-Tenant-Host": host },
    cache: "no-store",
  });
  const payload = (await response.json().catch(() => ({}))) as SearchResponse;
  const listings = payload.data ?? [];
  const t = await getSiteCopy();
  const heading = "area" in location
    ? `${location.area.name}, ${location.city.name}`
    : location.name;
  const areas = "area" in location ? [] : location.areas;

  return (
    <main className="site-search mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8">
      <div className="grid gap-2">
        <p className="text-sm text-slate-500">
          <SiteLink href="/cities" className="hover:underline">{t.cities}</SiteLink>
          {" / "}
          {"area" in location ? (
            <>
              <SiteLink href={`/city/${location.city.slug}`} className="hover:underline">{location.city.name}</SiteLink>
              {" / "}
              <span>{location.area.name}</span>
            </>
          ) : (
            <span>{location.name}</span>
          )}
        </p>
        <h1 className="text-3xl font-semibold text-slate-900">{heading}</h1>
        <p className="text-sm text-slate-600">{t.propertiesIn}</p>
        <p className="text-sm text-muted-foreground">
          {payload.meta?.total ?? listings.length} {(payload.meta?.total ?? listings.length) === 1 ? t.publishedOne : t.publishedMany}
        </p>
      </div>
      {areas.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {areas.map((area) => (
            <SiteLink
              key={area.id}
              href={`/city/${location.slug}/${area.slug}`}
              className="rounded-full border border-slate-200 bg-white px-3 py-1 text-sm text-slate-700 hover:bg-slate-50"
            >
              {area.name}
            </SiteLink>
          ))}
        </div>
      ) : null}
      {!response.ok ? (
        <p className="text-sm text-destructive">{payload.message ?? t.couldNotLoad}</p>
      ) : listings.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">{t.noMatch}</p>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {listings.map((listing) => (
            <PropertyCard key={listing.id} listing={listing} />
          ))}
        </div>
      )}
    </main>
  );
}

async function fetchCity(citySlug: string): Promise<LocationCity | null> {
  const host = requestHost(await headers());
  const response = await fetch(laravelUrl(`/api/v1/site/locations/${encodeURIComponent(citySlug)}`), {
    headers: { Accept: "application/json", "X-Tenant-Host": host },
    cache: "no-store",
  });
  if (!response.ok) {
    return null;
  }
  const payload = (await response.json().catch(() => ({}))) as { data?: LocationCity };
  return payload.data ?? null;
}

async function fetchArea(citySlug: string, areaSlug: string): Promise<{ city: { id: number; name: string; slug: string }; area: LocationArea } | null> {
  const host = requestHost(await headers());
  const response = await fetch(
    laravelUrl(`/api/v1/site/locations/${encodeURIComponent(citySlug)}/${encodeURIComponent(areaSlug)}`),
    {
      headers: { Accept: "application/json", "X-Tenant-Host": host },
      cache: "no-store",
    },
  );
  if (!response.ok) {
    return null;
  }
  const payload = (await response.json().catch(() => ({}))) as {
    data?: { city: { id: number; name: string; slug: string }; area: LocationArea };
  };
  return payload.data ?? null;
}
