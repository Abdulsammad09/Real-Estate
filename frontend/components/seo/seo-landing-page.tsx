import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/seo/json-ld";
import { PropertyCard } from "@/components/site/property-card";
import { SaveSearchForm } from "@/components/site/save-search-form";
import { laravelUrl } from "@/lib/session";
import { breadcrumbJsonLd, searchBreadcrumbs } from "@/lib/seo/json-ld";
import { searchMetadata } from "@/lib/seo/metadata";
import { classifyHost, requestHost } from "@/lib/seo/host";
import { listingPurpose, type SeoPurpose } from "@/lib/seo/routes";
import type { SiteListing } from "@/lib/site-api";
import { getSiteCopy } from "@/lib/site-locale-server";

type SearchResponse = {
  data?: SiteListing[];
  meta?: { total?: number };
  message?: string;
};

export async function seoLandingMetadata(
  purpose: SeoPurpose,
  typeSlug?: string,
  areaSlug?: string,
): Promise<Metadata> {
  return searchMetadata({
    purpose,
    typeName: typeSlug ? titleFromSlug(typeSlug) : null,
    typeSlug,
    areaName: areaSlug ? titleFromSlug(areaSlug) : null,
    areaSlug,
  });
}

export async function SeoLandingPage({
  purpose,
  typeSlug,
  areaSlug,
}: {
  purpose: SeoPurpose;
  typeSlug?: string;
  areaSlug?: string;
}) {
  const host = requestHost(await headers());
  if (classifyHost(host) !== "tenant") {
    notFound();
  }

  const query = new URLSearchParams({
    purpose: listingPurpose(purpose),
    per_page: "48",
  });
  if (typeSlug) {
    query.set("type", typeSlug);
  }
  if (areaSlug) {
    query.set("area", areaSlug);
  }

  const response = await fetch(laravelUrl(`/api/v1/site/properties?${query.toString()}`), {
    headers: {
      Accept: "application/json",
      "X-Tenant-Host": host,
    },
    cache: "no-store",
  });
  const payload = (await response.json().catch(() => ({}))) as SearchResponse;
  const listings = payload.data ?? [];
  const t = await getSiteCopy();
  const heading = headingFor(purpose, typeSlug, areaSlug, t);
  const seo = await fetch(laravelUrl("/api/v1/site/seo"), {
    headers: { Accept: "application/json", "X-Tenant-Host": host },
    cache: "no-store",
  });
  const seoPayload = seo.ok ? ((await seo.json()) as { canonical_base_url?: string }) : null;
  const baseUrl = seoPayload?.canonical_base_url ?? "";

  return (
    <main className="site-search mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8">
      {baseUrl ? (
        <JsonLd
          data={breadcrumbJsonLd(
            searchBreadcrumbs(
              purpose,
              typeSlug ? titleFromSlug(typeSlug) : null,
              typeSlug,
              areaSlug ? titleFromSlug(areaSlug) : null,
              areaSlug,
            ),
            baseUrl,
          )}
        />
      ) : null}
      <div className="grid gap-2">
        <h1 className="text-3xl font-semibold">{heading}</h1>
        <p className="text-sm text-muted-foreground">
          {payload.meta?.total ?? listings.length} {(payload.meta?.total ?? listings.length) === 1 ? t.publishedOne : t.publishedMany}
        </p>
      </div>
      <SaveSearchForm
        filters={{
          purpose: listingPurpose(purpose),
          property_type: typeSlug,
          area: areaSlug,
        }}
      />
      {!response.ok ? (
        <p className="text-sm text-destructive">{payload.message ?? t.couldNotLoad}</p>
      ) : listings.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
          {t.noMatch}
        </p>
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

function headingFor(
  purpose: SeoPurpose,
  typeSlug: string | undefined,
  areaSlug: string | undefined,
  t: Awaited<ReturnType<typeof getSiteCopy>>,
): string {
  if (!typeSlug && !areaSlug) {
    return purpose === "rent" ? t.rentHeading : t.buyHeading;
  }
  const action = purpose === "rent" ? t.rent : t.buy;
  const type = typeSlug ? titleFromSlug(typeSlug) : t.properties;
  return areaSlug ? `${action} ${type} · ${titleFromSlug(areaSlug)}` : `${action} ${type}`;
}

function titleFromSlug(slug: string): string {
  return slug
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}
