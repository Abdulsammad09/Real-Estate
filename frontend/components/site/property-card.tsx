"use client";

import { Bath, BedDouble, Heart, MapPin, Maximize } from "lucide-react";
import { SiteLink } from "@/components/site/site-path";
import { PropertyCardMedia } from "@/components/site/property-card-media";
import { ShortlistButton } from "@/components/site/shortlist-button";
import { useDarSite } from "@/components/site/dar/dar-site";
import { useSiteLocale } from "@/components/site/site-locale";
import { floorLabel } from "@/lib/floor";
import { formatArea, formatPkr } from "@/lib/format";
import { readShortlist, subscribeShortlist, toggleShortlist } from "@/lib/shortlist";
import type { SiteListing } from "@/lib/site-api";
import { useEffect, useState } from "react";

export function PropertyCard({
  listing,
  layout = "grid",
}: {
  listing: SiteListing;
  layout?: "grid" | "list";
}) {
  const dar = useDarSite();
  const { t } = useSiteLocale();
  const location = [listing.area?.name, listing.city?.name].filter(Boolean).join(", ");
  if (dar) {
    return <DarPropertyCard listing={listing} layout={layout} />;
  }
  const area = formatArea(listing.area_value, listing.area_unit);
  const dimensions = listing.plot_length && listing.plot_width ? `${listing.plot_length} x ${listing.plot_width} ft` : null;
  const facts = [
    listing.bedrooms != null ? `${listing.bedrooms} bd` : null,
    listing.bathrooms != null ? `${listing.bathrooms} ba` : null,
    area,
    floorLabel(listing.floor_number),
    dimensions,
    listing.is_corner_plot ? t.corner : null,
  ].filter(Boolean);
  const list = layout === "list";

  return (
    <article
      className={`property-card group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg ${
        list ? "w-full md:grid md:grid-cols-[minmax(18rem,42%)_1fr]" : ""
      }`}
    >
      <SiteLink href={`/property/${listing.slug}`} className={list ? "contents" : "block"}>
        <div className={`relative ${list ? "aspect-[16/10] md:aspect-auto md:min-h-[16rem]" : "aspect-[4/3]"}`}>
          <PropertyCardMedia listing={listing} />
          <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-slate-800 shadow-sm">
            {listing.purpose === "rent" ? t.forRent : t.forSale}
          </span>
          {listing.status === "sold" || listing.status === "rented" ? (
            <span className="absolute right-3 top-3 rounded-full bg-slate-900 px-2.5 py-1 text-[11px] font-semibold uppercase text-white">
              {listing.status}
            </span>
          ) : null}
        </div>
        <div className={`space-y-1.5 ${list ? "flex flex-col justify-center p-5" : "p-4"}`}>
          <p className={`font-semibold tracking-tight text-slate-900 ${list ? "text-2xl" : "text-xl"}`}>
            {formatPkr(listing.price)}
            {listing.price_negotiable ? <span className="ml-2 text-xs font-medium text-slate-500">{t.negotiable}</span> : null}
          </p>
          {facts.length > 0 ? <p className="text-sm text-slate-700">{facts.join(" · ")}</p> : null}
          <h3 className="line-clamp-1 text-sm font-medium text-slate-800">{listing.title}</h3>
          <p className="line-clamp-1 text-sm text-slate-500">
            {location || listing.property_type?.name || t.locationOnRequest}
          </p>
          {list ? (
            <p className="pt-2 text-sm text-slate-600">
              {[
                listing.property_type?.name,
                listing.has_boundary_wall ? t.boundaryWall : null,
                listing.reference_code,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
          ) : null}
        </div>
      </SiteLink>
      <div className={`px-4 pb-4 ${list ? "md:col-span-2" : ""}`}>
        <ShortlistButton listingId={listing.id} title={listing.title} />
      </div>
    </article>
  );
}

function darPrice(amount: number, purpose: string): string {
  const suffix = purpose === "rent" ? " / month" : "";
  if (amount >= 10_000_000) {
    return `PKR ${trimDar(amount / 10_000_000)} Crore${suffix}`;
  }
  if (amount >= 100_000) {
    return `PKR ${trimDar(amount / 100_000)} Lakh${suffix}`;
  }
  return `PKR ${amount.toLocaleString("en-PK")}${suffix}`;
}

function trimDar(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
}

function DarSaveButton({ listingId }: { listingId: number }) {
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const sync = () => setSaved(readShortlist().includes(listingId));
    sync();
    return subscribeShortlist(sync);
  }, [listingId]);

  return (
    <button
      type="button"
      aria-label={saved ? "Remove from saved" : "Save property"}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        toggleShortlist(listingId);
      }}
      className="grid size-9 place-items-center rounded-full border border-white/10 bg-background/80 text-foreground shadow-sm backdrop-blur transition hover:scale-105"
    >
      <Heart className={`size-4 ${saved ? "fill-primary text-primary" : ""}`} />
    </button>
  );
}

function DarPropertyCard({ listing, layout }: { listing: SiteListing; layout: "grid" | "list" }) {
  const location = [listing.area?.name, listing.city?.name].filter(Boolean).join(", ");
  const area = formatArea(listing.area_value, listing.area_unit);
  const list = layout === "list";

  return (
    <article
      className={`group overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition duration-300 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg ${
        list ? "sm:grid sm:grid-cols-[280px_1fr]" : ""
      }`}
    >
      <div className={`relative overflow-hidden ${list ? "aspect-[4/3] sm:aspect-auto sm:min-h-52" : "aspect-[4/3]"}`}>
        <SiteLink href={`/property/${listing.slug}`} className="absolute inset-0">
          <PropertyCardMedia listing={listing} />
        </SiteLink>
        <div className="pointer-events-none absolute left-3 top-3 flex gap-2">
          <span className="rounded-md bg-primary px-2 py-0.5 text-xs font-medium text-primary-foreground">
            {listing.purpose === "rent" ? "For Rent" : "For Sale"}
          </span>
          {listing.property_type?.name ? (
            <span className="rounded-md bg-secondary px-2 py-0.5 text-xs font-medium text-secondary-foreground">
              {listing.property_type.name}
            </span>
          ) : null}
        </div>
        <div className="absolute right-3 top-3">
          <DarSaveButton listingId={listing.id} />
        </div>
      </div>
      <div className="flex flex-col gap-3 p-4">
        <div>
          <p className="text-lg font-semibold text-primary">{darPrice(listing.price, listing.purpose)}</p>
          <SiteLink href={`/property/${listing.slug}`} className="mt-1 block text-base font-medium hover:text-primary">
            {listing.title}
          </SiteLink>
          <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
            <MapPin className="size-3.5" />
            {location || "Location on request"}
          </p>
        </div>
        <div className="mt-auto flex flex-wrap gap-3 text-sm text-foreground/80">
          {listing.bedrooms ? (
            <span className="inline-flex items-center gap-1">
              <BedDouble className="size-4 text-primary" />
              {listing.bedrooms} beds
            </span>
          ) : null}
          {listing.bathrooms ? (
            <span className="inline-flex items-center gap-1">
              <Bath className="size-4 text-primary" />
              {listing.bathrooms} baths
            </span>
          ) : null}
          {area ? (
            <span className="inline-flex items-center gap-1">
              <Maximize className="size-4 text-primary" />
              {area}
            </span>
          ) : null}
        </div>
      </div>
    </article>
  );
}
