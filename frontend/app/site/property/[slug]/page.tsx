import type { Metadata } from "next";
import { Suspense } from "react";
import { headers } from "next/headers";
import { SiteLink } from "@/components/site/site-path";
import { publicSiteBaseUrl } from "@/lib/site-path-server";
import { JsonLd } from "@/components/seo/json-ld";
import { PropertyCard } from "@/components/site/property-card";
import { PropertyContact } from "@/components/site/property-contact";
import { PropertyGallery } from "@/components/site/property-gallery";
import { PropertyInquiry } from "@/components/site/property-inquiry";
import { PropertyReviewForm } from "@/components/site/property-review-form";
import { PropertyViewingRequest } from "@/components/site/property-viewing-request";
import { ShortlistButton } from "@/components/site/shortlist-button";
import { PropertyMap } from "@/components/site/property-map";
import { PropertyShare } from "@/components/site/property-share";
import { StatusScreen } from "@/components/site/status-screen";
import { floorLabel } from "@/lib/floor";
import { MARLA_SQFT, formatArea, formatPkr, pricePerMarla } from "@/lib/format";
import { resolveMapPoint } from "@/lib/map";
import { contactPhone, contactWhatsapp, getPublicProperty, getSimilarProperties, isPlot } from "@/lib/public-site";
import { fetchTenantSeo } from "@/lib/seo/fetch";
import { requestHost } from "@/lib/seo/host";
import { breadcrumbJsonLd, listingBreadcrumbs, listingJsonLd } from "@/lib/seo/json-ld";
import { propertyMetadata } from "@/lib/seo/metadata";
import { getSiteCopy } from "@/lib/site-locale-server";
import { getSiteSettings } from "@/lib/site-api";
import { DarPropertyDetail } from "@/components/site/dar/dar-detail";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  return propertyMetadata(slug);
}

export default function PropertyDetailPage({ params }: PageProps) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <PropertyDetail params={params} />
    </Suspense>
  );
}

function listedOn(value: string | null): string | null {
  if (!value) {
    return null;
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function unitPrice(price: number | null, value: number | string | null, unit: string | null): string | null {
  const amount = Number(value);
  if (price == null || !Number.isFinite(amount) || amount <= 0) {
    return null;
  }
  const labels: Record<string, string> = {
    marla: "marla",
    kanal: "kanal",
    sqft: "sq ft",
    sqyd: "sq yd",
  };
  return `${formatPkr(Math.round(price / amount))} per ${labels[unit ?? ""] ?? unit ?? "unit"}`;
}

async function PropertyDetail({ params }: PageProps) {
  const { slug } = await params;
  const [{ property, status, message }, settingsPayload, similar, t] = await Promise.all([
    getPublicProperty(slug),
    getSiteSettings(),
    getSimilarProperties(slug),
    getSiteCopy(),
  ]);

  if (status === 404 || !property) {
    return <StatusScreen title="Property not found" message={message ?? "This listing is not available."} />;
  }

  if (status === 503) {
    return (
      <StatusScreen
        title="This website is currently unavailable"
        message="This agency website is not available right now. Please try again later."
      />
    );
  }

  const settings = settingsPayload.kind === "ok" ? settingsPayload.data : null;
  if (settings?.subdomain === "dar-estates") {
    return <DarPropertyDetail property={property} settings={settings} similar={similar} />;
  }
  const agencyName = settings?.name ?? "Agency";
  const plot = isPlot(property);
  const soldOrRented = property.status === "sold" || property.status === "rented";
  const location = [property.area?.name, property.city?.name].filter(Boolean).join(", ");
  const phone = contactPhone(settings?.phone, property);
  const whatsapp = contactWhatsapp(settings?.whatsapp, settings?.phone, property);
  const area = formatArea(property.area_value, property.area_unit);
  const floor = floorLabel(property.floor_number);
  const listed = listedOn(property.published_at);
  const perUnit = plot ? unitPrice(property.price, property.area_value, property.area_unit) : null;
  const perMarla = pricePerMarla(property.price, property.area_sqft, property.area_value, property.area_unit);
  const dimensions =
    plot && property.plot_length && property.plot_width ? `${property.plot_length} x ${property.plot_width} ft` : null;
  const mapPoint = await resolveMapPoint(property);
  const related = plot ? similar.filter((listing) => listing.property_type?.category === "plot") : similar;
  const amenityGroups = new Map<string, typeof property.amenities>();
  for (const amenity of property.amenities ?? []) {
    const group = amenity.group || "features";
    amenityGroups.set(group, [...(amenityGroups.get(group) ?? []), amenity]);
  }
  const seo = await fetchTenantSeo(requestHost(await headers()));
  const seoProperty = {
    title: property.title,
    slug: property.slug,
    purpose: property.purpose,
    description: property.description,
    price: property.price,
    status: property.status,
    address: property.address,
    property_type: property.property_type,
    city: property.city,
    area: property.area,
    cover_image: property.cover_image,
    images: property.images,
    published_at: property.published_at,
  };

  const highlightCards = plot
    ? [
        area ? [t.area, area] : null,
        dimensions ? [t.dimensions, dimensions] : null,
        [t.cornerPlot, property.is_corner_plot ? t.yes : t.no],
        [t.boundaryWall, property.has_boundary_wall ? t.yes : t.no],
        perUnit ? [t.pricePerUnit, perUnit] : null,
        property.possession ? [t.possession, property.possession] : null,
      ]
    : [
        property.bedrooms != null ? [t.beds, String(property.bedrooms)] : null,
        property.bathrooms != null ? [t.baths, String(property.bathrooms)] : null,
        area ? [t.area, area] : null,
        floor ? [t.floor, floor] : null,
        property.furnished ? [t.furnished, property.furnished] : null,
        property.possession ? [t.possession, property.possession] : null,
      ];

  return (
    <main className="site-detail mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-8">
      {seo.status === "ok" ? (
        <>
          <JsonLd data={listingJsonLd(seoProperty, seo.payload.canonical_base_url)} />
          <JsonLd
            data={breadcrumbJsonLd(
              listingBreadcrumbs({
                ...seoProperty,
                price: property.price ?? 0,
              }),
              seo.payload.canonical_base_url,
            )}
          />
        </>
      ) : null}

      <div className="flex flex-wrap items-center gap-2 text-sm text-slate-500">
        <SiteLink href={plot ? "/plots" : property.purpose === "rent" ? "/rent" : "/buy"} className="underline-offset-4 hover:underline">
          {plot ? t.plots : property.purpose === "rent" ? t.rent : t.buy}
        </SiteLink>
        <span>/</span>
        <span>{property.property_type?.name ?? "Property"}</span>
        {property.area?.name ? (
          <>
            <span>/</span>
            <span>{property.area.name}</span>
          </>
        ) : null}
      </div>

      <section className={plot ? "overflow-hidden rounded-2xl bg-slate-900 px-5 py-6 text-white sm:px-8" : ""}>
        <div className="flex flex-wrap items-center gap-2">
          <span className={`px-2 py-1 text-xs font-medium uppercase tracking-wide ${plot ? "bg-white text-slate-900" : "bg-slate-900 text-white"}`}>
            {property.purpose === "rent" ? t.forRent : t.forSale}
          </span>
          {plot ? (
            <span className="border border-white/30 px-2 py-1 text-xs font-medium uppercase tracking-wide text-white">
              {property.property_type?.name ?? "Plot"}
            </span>
          ) : null}
          {soldOrRented ? (
            <span className="bg-slate-700 px-2 py-1 text-xs font-semibold uppercase tracking-wide text-white">
              {property.status === "rented" ? t.rented : t.sold}
            </span>
          ) : null}
          <span className={`text-xs ${plot ? "text-white/70" : "text-slate-500"}`}>{property.reference_code}</span>
        </div>
        <h1 className={`mt-3 text-3xl font-semibold tracking-tight sm:text-4xl ${plot ? "text-white" : "text-slate-900"}`}>
          {property.title}
        </h1>
        <p className={`mt-2 ${plot ? "text-white/80" : "text-slate-600"}`}>{property.address || location || t.locationOnRequest}</p>
        <div className="mt-3">
          <ShortlistButton listingId={property.id} title={property.title} />
        </div>
        <PropertyShare
          url={seo.status === "ok" ? `${(await publicSiteBaseUrl(seo.payload.canonical_base_url)).replace(/\/$/, "")}/property/${property.slug}` : ""}
          title={property.title}
          inverted={plot}
        />
        <p className={`mt-4 text-3xl font-semibold tracking-tight ${plot ? "text-white" : "text-slate-900"}`}>
          {property.price == null ? t.priceOnRequest : formatPkr(property.price)}
          {property.price_negotiable ? (
            <span className={`ml-2 text-sm font-normal ${plot ? "text-white/70" : "text-slate-500"}`}>{t.negotiable}</span>
          ) : null}
        </p>
        {perMarla ? (
          <p className={`mt-1 text-sm ${plot ? "text-white/75" : "text-slate-600"}`}>
            {perMarla}
            <span> {t.usingSqft} {MARLA_SQFT} {t.sqftPerMarla}</span>
          </p>
        ) : null}
        {perUnit && property.area_unit !== "marla" ? (
          <p className={`mt-1 text-sm ${plot ? "text-white/75" : "text-slate-600"}`}>{perUnit}</p>
        ) : null}
        {listed ? <p className={`mt-2 text-sm ${plot ? "text-white/65" : "text-slate-500"}`}>{t.listed} {listed}</p> : null}
      </section>

      <PropertyGallery images={property.images ?? []} title={property.title} />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {highlightCards
          .filter((item): item is [string, string] => Boolean(item))
          .map(([label, value]) => (
            <div key={label} className="rounded-xl border border-slate-200 bg-white px-4 py-4">
              <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
              <p className="mt-1 text-lg font-semibold capitalize text-slate-900">{value}</p>
            </div>
          ))}
      </div>

      {property.video_file_url ? (
        <section>
          <h2 className="mb-3 text-lg font-semibold text-slate-900">{t.listingVideo}</h2>
          <video className="w-full bg-black" controls preload="metadata" src={property.video_file_url}>
            Your browser cannot play this video.
          </video>
        </section>
      ) : property.video_url ? (
        <a href={property.video_url} target="_blank" rel="noreferrer" className="text-sm font-medium underline">
          {t.watchVideo}
        </a>
      ) : null}

      {plot ? (
        <section className="flex flex-col gap-3">
          <div>
            <h2 className="text-2xl font-semibold text-slate-900">{t.plotSits}</h2>
            <p className="mt-1 text-sm text-slate-600">
              {property.address || location || "The agency has not saved a street address for this listing."}
            </p>
          </div>
          {mapPoint ? (
            <PropertyMap point={mapPoint} title={property.title} />
          ) : (
            <p className="rounded-xl border border-dashed border-slate-300 bg-white px-5 py-8 text-sm text-slate-600">
              {property.address || property.area?.name
                ? "The map could not be placed from the saved address. Ask the agency for the plot location."
                : "A map needs a saved address or area. Ask the agency for the plot location."}
            </p>
          )}
        </section>
      ) : null}

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.7fr)_minmax(18rem,0.9fr)]">
        <div className="flex flex-col gap-8">
          {plot ? (
            <section className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="text-lg font-semibold text-slate-900">{t.checkPlot}</h2>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {[
                  [t.size, area ?? t.areaOnRequest],
                  [t.frontage, dimensions ?? t.dimensionsMissing],
                  [t.corner, property.is_corner_plot ? t.cornerYes : t.cornerNo],
                  [t.boundaryWall, property.has_boundary_wall ? t.wallYes : t.wallNo],
                  [t.possession, property.possession ?? t.possessionMissing],
                  [t.askingPrice, property.price == null ? t.priceOnRequest : formatPkr(property.price)],
                ].map(([title, copy]) => (
                  <li key={title} className="rounded-lg bg-slate-50 px-4 py-3">
                    <p className="text-xs uppercase tracking-wide text-slate-500">{title}</p>
                    <p className="mt-1 text-sm font-medium text-slate-900">{copy}</p>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-lg font-semibold text-slate-900">{plot ? t.plotFacts : t.facts}</h2>
            <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
              <Fact label={t.type} value={property.property_type?.name ?? "—"} />
              <Fact label={t.purpose} value={property.purpose === "rent" ? t.rent : t.sale} />
              <Fact label={t.area} value={area ?? t.areaOnRequest} />
              {!plot ? <Fact label={t.bedrooms} value={property.bedrooms ?? "—"} /> : null}
              {!plot ? <Fact label={t.bathrooms} value={property.bathrooms ?? "—"} /> : null}
              {!plot ? <Fact label={t.floors} value={property.floors ?? "—"} /> : null}
              {!plot && floor ? <Fact label={t.floor} value={floor} /> : null}
              {dimensions ? <Fact label={t.dimensions} value={dimensions} /> : null}
              {plot ? <Fact label={t.cornerPlot} value={property.is_corner_plot ? t.yes : t.no} /> : null}
              {plot ? <Fact label={t.boundaryWall} value={property.has_boundary_wall ? t.yes : t.no} /> : null}
              {!plot ? <Fact label={t.furnished} value={property.furnished ?? "—"} /> : null}
              {property.year_built ? <Fact label={t.yearBuilt} value={property.year_built} /> : null}
              {property.possession ? <Fact label={t.possession} value={property.possession} /> : null}
              <Fact label={t.reference} value={property.reference_code} />
              {property.views_count > 0 ? <Fact label={t.views} value={property.views_count} /> : null}
            </dl>
          </section>

          {property.description ? (
            <section className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="text-lg font-semibold text-slate-900">{plot ? t.aboutPlot : t.description}</h2>
              <p className="mt-2 whitespace-pre-wrap leading-7 text-slate-700">{property.description}</p>
            </section>
          ) : null}

          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-lg font-semibold text-slate-900">{plot ? t.plotFeatures : t.amenities}</h2>
            {amenityGroups.size > 0 ? (
              <div className="mt-3 grid gap-4">
                {[...amenityGroups.entries()].map(([group, items]) => (
                  <div key={group}>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{group}</p>
                    <ul className="mt-2 flex flex-wrap gap-2">
                      {items.map((amenity) => (
                        <li key={amenity.id} className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-sm text-slate-700">
                          {amenity.name}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-sm text-slate-600">{plot ? t.noPlotFeatures : t.noAmenities}</p>
            )}
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-lg font-semibold text-slate-900">{t.neighborhood}</h2>
            <dl className="mt-3 grid gap-3 sm:grid-cols-3">
              <Fact label={t.city} value={property.city?.name ?? "—"} />
              <Fact label={t.area} value={property.area?.name ?? "—"} />
              <Fact label={t.address} value={property.address ?? t.onRequest} />
            </dl>
            {!plot && !mapPoint ? (
              <p className="mt-4 text-sm text-slate-600">{t.mapHint}</p>
            ) : null}
            {!plot && mapPoint ? (
              <div className="mt-4">
                <PropertyMap point={mapPoint} title={property.title} />
              </div>
            ) : null}
            {property.area?.slug ? (
              <SiteLink
                href={`/properties?area=${property.area.slug}`}
                className="mt-4 inline-block text-sm font-medium text-slate-800 underline-offset-4 hover:underline"
              >
                {t.moreIn} {property.area.name}
              </SiteLink>
            ) : null}
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-lg font-semibold text-slate-900">{t.listingPrice}</h2>
            <dl className="mt-3 grid gap-3 sm:grid-cols-2">
              <Fact label={t.askingPrice} value={property.price == null ? t.priceOnRequest : formatPkr(property.price)} />
              {perMarla ? <Fact label={t.pricePerMarla} value={perMarla} /> : null}
              {perUnit && property.area_unit !== "marla" ? <Fact label={t.pricePerUnit} value={perUnit} /> : null}
              <Fact label={t.negotiable} value={property.price_negotiable ? t.yes : t.no} />
              <Fact label={t.listedOn} value={listed ?? "—"} />
              {property.down_payment != null ? <Fact label={t.downPayment} value={formatPkr(property.down_payment)} /> : null}
              {property.installment_amount != null ? <Fact label={t.installment} value={formatPkr(property.installment_amount)} /> : null}
              {property.installment_count != null ? <Fact label={t.installments} value={property.installment_count} /> : null}
            </dl>
            {(property.price_history ?? []).length > 0 ? (
              <ul className="mt-4 grid gap-2 text-sm text-slate-700">
                {property.price_history.map((row) => (
                  <li key={`${row.recorded_at}-${row.price}`}>
                    {formatPkr(row.price)} · {new Date(row.recorded_at).toLocaleDateString("en-GB")}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-slate-600">{t.noPriceHistory}</p>
            )}
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-lg font-semibold text-slate-900">{t.documents}</h2>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {[
                ["allotment", t.allotment],
                ["transfer", t.transfer],
                ["registry", t.registry],
                ["possession_letter", t.possessionLetter],
                ["noc", t.noc],
              ].map(([key, label]) => (
                <li key={key} className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">
                  {property.documents?.[key] ? t.available : t.notMarked} · {label}
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-lg font-semibold text-slate-900">{t.reviews}</h2>
            {(property.reviews ?? []).length === 0 ? (
              <p className="mt-2 text-sm text-slate-600">{t.noReviews}</p>
            ) : (
              <ul className="mt-3 grid gap-3">
                {property.reviews.map((review) => (
                  <li key={review.id} className="rounded-lg bg-slate-50 px-4 py-3">
                    <p className="text-sm font-medium text-slate-900">{review.name} · {review.rating}/5</p>
                    <p className="mt-1 text-sm text-slate-600">{review.body}</p>
                  </li>
                ))}
              </ul>
            )}
            <PropertyReviewForm slug={property.slug} />
          </section>
        </div>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-6 lg:self-start">
          <PropertyContact
            propertyId={property.id}
            agencyName={agencyName}
            phone={phone}
            whatsapp={whatsapp}
            email={settings?.email ?? null}
            agentName={property.agent?.name ?? null}
          />
          <PropertyInquiry
            propertyId={property.id}
            enabled={property.inquiry_enabled && property.status === "published"}
            status={property.status}
          />
          <PropertyViewingRequest
            propertyId={property.id}
            enabled={property.inquiry_enabled && property.status === "published"}
          />
        </aside>
      </div>

      {related.length > 0 ? (
        <section>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-2xl font-semibold text-slate-900">{plot ? t.similarPlots : t.similarHomes}</h2>
              <p className="mt-1 text-sm text-slate-600">
                {plot ? t.similarPlotsCopy : t.similarCopy}
              </p>
            </div>
            <SiteLink
              href={plot ? "/plots" : property.purpose === "rent" ? "/rent" : "/buy"}
              className="text-sm font-medium text-slate-800 underline-offset-4 hover:underline"
            >
              {t.viewMore}
            </SiteLink>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-3">
            {related.map((listing) => (
              <PropertyCard key={listing.id} listing={listing} />
            ))}
          </div>
        </section>
      ) : null}
    </main>
  );
}

function Fact({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
      <dt className="text-xs uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-1 font-medium capitalize text-slate-900">{value}</dd>
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <div className="h-8 w-48 animate-pulse rounded bg-slate-200" />
      <div className="mt-6 aspect-[16/10] animate-pulse bg-slate-200" />
    </div>
  );
}
