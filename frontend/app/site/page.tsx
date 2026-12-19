import type { Metadata } from "next";
import { Suspense } from "react";
import { headers } from "next/headers";
import { SiteLink } from "@/components/site/site-path";
import { JsonLd } from "@/components/seo/json-ld";
import { HomeSearch } from "@/components/site/home-search";
import { MarlaCalculator } from "@/components/site/marla-calculator";
import { PropertyCard } from "@/components/site/property-card";
import { PropertyPhoto } from "@/components/site/property-photo";
import { telHref } from "@/lib/format";
import { fetchTenantSeo } from "@/lib/seo/fetch";
import { requestHost } from "@/lib/seo/host";
import { organizationJsonLd } from "@/lib/seo/json-ld";
import { homeMetadata } from "@/lib/seo/metadata";
import { getSiteCopy } from "@/lib/site-locale-server";
import { getSiteHome, type SiteListing } from "@/lib/site-api";
import { DarHome } from "@/components/site/dar/dar-home";

export function generateMetadata(): Promise<Metadata> {
  return homeMetadata();
}

function coverOf(listing: SiteListing | undefined) {
  return listing?.cover_image ?? listing?.images?.[0] ?? null;
}

async function AgencyHome() {
  const payload = await getSiteHome();
  const t = await getSiteCopy();

  if (payload.kind !== "ok") {
    return null;
  }

  if (payload.data.settings.subdomain === "dar-estates") {
    return <DarHome data={payload.data} />;
  }

  const { settings, featured, latest, plots = [], counts_by_type: countsByType, counts_by_area: countsByArea } = payload.data;
  const featuredListings = featured.slice(0, 8);
  const latestListings = latest.filter((listing) => !featuredListings.some((item) => item.id === listing.id)).slice(0, 6);
  const catalog = [...featured, ...latest];
  const hero = coverOf(featuredListings[0] ?? latest[0]);
  const saleCount = catalog.filter((listing) => listing.purpose === "sale").length;
  const rentCount = catalog.filter((listing) => listing.purpose === "rent").length;
  const call = telHref(settings.phone);
  const seo = await fetchTenantSeo(requestHost(await headers()));

  return (
    <main className="site-home">
      {seo.status === "ok" ? (
        <JsonLd data={organizationJsonLd(seo.payload.data.settings, seo.payload.canonical_base_url)} />
      ) : null}
      <section className="home-hero relative min-h-[28rem] overflow-hidden bg-slate-900 text-white">
        {hero ? (
          <PropertyPhoto
            src={hero.url}
            medium={hero.medium_url}
            thumb={hero.thumb_url}
            alt=""
            priority
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : null}
        <div className="absolute inset-0 bg-slate-950/55" />
        <div className="relative mx-auto flex w-full max-w-6xl flex-col gap-5 px-4 py-16 sm:py-20">
          <p className="text-sm font-medium text-white/80">{settings.name}</p>
          <h1 className="max-w-3xl text-4xl font-semibold sm:text-5xl">{t.heroTitle}</h1>
          <p className="max-w-2xl text-base leading-7 text-white/90">
            {t.heroCopy}
          </p>
          <HomeSearch />
        </div>
      </section>

      <section className="home-paths border-b border-slate-200 bg-white">
        <div className="mx-auto grid w-full max-w-6xl gap-px bg-slate-200 sm:grid-cols-3">
          <SiteLink href="/buy" className="bg-white px-6 py-8 hover:bg-slate-50">
            <p className="text-sm font-medium text-slate-500">{t.forSale}</p>
            <h2 className="mt-1 text-2xl font-semibold text-slate-900">{t.buyProperty}</h2>
            <p className="mt-2 text-sm text-slate-600">
              {saleCount > 0 ? `${saleCount} ${saleCount === 1 ? t.publishedOne : t.publishedMany}` : t.browseSale}
            </p>
          </SiteLink>
          <SiteLink href="/rent" className="bg-white px-6 py-8 hover:bg-slate-50">
            <p className="text-sm font-medium text-slate-500">{t.forRent}</p>
            <h2 className="mt-1 text-2xl font-semibold text-slate-900">{t.rentProperty}</h2>
            <p className="mt-2 text-sm text-slate-600">
              {rentCount > 0 ? `${rentCount} ${rentCount === 1 ? t.publishedOne : t.publishedMany}` : t.browseRent}
            </p>
          </SiteLink>
          <SiteLink href="/plots" className="bg-white px-6 py-8 hover:bg-slate-50">
            <p className="text-sm font-medium text-slate-500">{t.land}</p>
            <h2 className="mt-1 text-2xl font-semibold text-slate-900">{t.plotsAndLand}</h2>
            <p className="mt-2 text-sm text-slate-600">
              {plots.length > 0
                ? `${plots.length} ${plots.length === 1 ? t.publishedOne : t.publishedMany}`
                : t.browsePlots}
            </p>
          </SiteLink>
        </div>
      </section>

      <section className="border-b border-slate-200 bg-slate-50">
        <div className="mx-auto grid w-full max-w-6xl gap-6 px-4 py-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
          <div>
            <p className="text-sm font-medium text-slate-500">{t.beforeYouCall}</p>
            <h2 className="mt-1 text-2xl font-semibold text-slate-900">{t.listingShows}</h2>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              {t.listingShowsCopy}
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              [t.priceInPkr, t.priceInPkrCopy],
              [t.areaAndUnit, t.areaAndUnitCopy],
              [t.houseOrPlot, t.houseOrPlotCopy],
              [t.inquiryShort, t.inquiryShortCopy],
            ].map(([title, copy]) => (
              <article key={title} className="rounded-xl border border-slate-200 bg-white p-4">
                <h3 className="font-semibold text-slate-900">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{copy}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {countsByType.length > 0 ? (
        <section className="border-b border-slate-200">
          <div className="mx-auto flex w-full max-w-6xl flex-wrap gap-2 px-4 py-4">
            {countsByType.map((item) => (
              <SiteLink
                key={item.id}
                href={item.id ? `/properties?property_type=${item.id}` : "/properties"}
                className="border border-slate-200 px-3 py-1.5 text-sm text-slate-700 hover:border-slate-400"
              >
                {item.name ?? "Type"} · {item.count}
              </SiteLink>
            ))}
          </div>
        </section>
      ) : null}

      <section className="mx-auto w-full max-w-6xl px-4 py-10">
        <div className="mb-5 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold text-slate-900">{t.featured}</h2>
            <p className="mt-1 text-sm text-slate-600">{t.featuredCopy}</p>
          </div>
          <SiteLink href="/properties" className="text-sm font-medium text-slate-800 underline-offset-4 hover:underline">
            {t.viewAll}
          </SiteLink>
        </div>
        {featuredListings.length === 0 ? (
          <div className="border border-dashed border-slate-300 px-6 py-12 text-center text-slate-600">
            {t.noFeatured}
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featuredListings.map((listing) => (
              <PropertyCard key={listing.id} listing={listing} />
            ))}
          </div>
        )}
      </section>

      {latestListings.length > 0 ? (
        <section className="mx-auto w-full max-w-6xl px-4 pb-10">
          <div className="mb-5">
              <h2 className="text-2xl font-semibold text-slate-900">{t.latest}</h2>
              <p className="mt-1 text-sm text-slate-600">{t.latestCopy}</p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {latestListings.map((listing) => (
              <PropertyCard key={listing.id} listing={listing} />
            ))}
          </div>
        </section>
      ) : null}

      {plots.length > 0 ? (
        <section className="mx-auto w-full max-w-6xl px-4 pb-10">
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-semibold text-slate-900">{t.plotsAndLand}</h2>
              <p className="mt-1 text-sm text-slate-600">{t.plotsHomeCopy}</p>
            </div>
            <SiteLink href="/plots" className="text-sm font-medium text-slate-800 underline-offset-4 hover:underline">
              {t.viewPlots}
            </SiteLink>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {plots.map((listing) => (
              <PropertyCard key={listing.id} listing={listing} />
            ))}
          </div>
        </section>
      ) : null}

      <MarlaCalculator />

      <section className="border-y border-slate-200 bg-white">
        <div className="mx-auto w-full max-w-6xl px-4 py-10">
          <h2 className="text-2xl font-semibold text-slate-900">{t.howToInquire}</h2>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-600">
            {t.howToInquireCopy}
          </p>
          <ol className="mt-6 grid gap-4 md:grid-cols-3">
            {[
              ["01", t.stepSearch, t.stepSearchCopy],
              ["02", t.stepOpen, t.stepOpenCopy],
              ["03", t.stepContact, t.stepContactCopy],
            ].map(([step, title, copy]) => (
              <li key={step} className="rounded-xl border border-slate-200 bg-slate-50 px-5 py-5">
                <p className="text-sm font-semibold text-slate-500">{step}</p>
                <h3 className="mt-2 text-lg font-semibold text-slate-900">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{copy}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {countsByArea.length > 0 ? (
        <section className="border-t border-slate-200 bg-slate-50">
          <div className="mx-auto w-full max-w-6xl px-4 py-10">
            <h2 className="text-2xl font-semibold text-slate-900">{t.browseByArea}</h2>
            <p className="mt-1 text-sm text-slate-600">{t.browseByAreaCopy}</p>
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {countsByArea.map((item) => {
                const match = catalog.find((listing) => listing.area?.id === item.id);
                const photo = coverOf(match);
                return (
                  <SiteLink
                    key={item.id}
                    href={item.city_slug && item.slug ? `/city/${item.city_slug}/${item.slug}` : item.slug ? `/properties?area=${item.slug}` : "/properties"}
                    className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                  >
                    <div className="relative aspect-[16/10] bg-slate-200">
                      {photo ? (
                        <PropertyPhoto
                          src={photo.url}
                          medium={photo.medium_url}
                          thumb={photo.thumb_url}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      ) : null}
                    </div>
                    <div className="px-3 py-3">
                      <p className="font-semibold text-slate-900">{item.name ?? "Area"}</p>
                      <p className="text-sm text-slate-500">{item.count} {item.count === 1 ? t.publishedOne : t.publishedMany}</p>
                    </div>
                  </SiteLink>
                );
              })}
            </div>
          </div>
        </section>
      ) : null}

      <section className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-10 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-2xl font-semibold text-slate-900">{t.talkTo} {settings.name}</h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
              {settings.about_text || t.talkCopy}
            </p>
            {settings.address ? <p className="mt-2 text-sm text-slate-500">{settings.address}</p> : null}
          </div>
          <div className="flex flex-wrap gap-3">
            {call ? (
              <a href={call} className="rounded-full px-4 py-2.5 text-sm font-semibold text-white" style={{ backgroundColor: "var(--site-primary)" }}>
                {t.call} {settings.phone}
              </a>
            ) : null}
            <SiteLink href="/contact" className="rounded-full border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-800">
              {t.contactAgency}
            </SiteLink>
          </div>
        </div>
      </section>
    </main>
  );
}

export default function AgencyHomePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-6xl px-4 py-12">
          <div className="h-10 w-64 animate-pulse bg-slate-200" />
        </div>
      }
    >
      <AgencyHome />
    </Suspense>
  );
}
