import Link from "next/link";
import { formatArea, formatPkr } from "@/lib/format";
import type { SiteListing } from "@/lib/site-api";

export function PropertyCard({ listing }: { listing: SiteListing }) {
  const image = listing.cover_image?.medium_url || listing.cover_image?.url || listing.cover_image?.thumb_url;
  const location = [listing.area?.name, listing.city?.name].filter(Boolean).join(", ");
  const area = formatArea(listing.area_value, listing.area_unit);

  return (
    <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <Link href={`/property/${listing.slug}`} className="block">
        <div className="relative aspect-[4/3] bg-slate-100">
          {image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={image} alt={listing.title} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-slate-500">No photo</div>
          )}
          <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-slate-800">
            {listing.purpose === "rent" ? "Rent" : "Sale"}
          </span>
        </div>
        <div className="space-y-2 p-4">
          <p className="text-lg font-semibold" style={{ color: "var(--site-primary)" }}>
            {formatPkr(listing.price)}
            {listing.price_negotiable ? <span className="ml-2 text-xs font-medium text-slate-500">Negotiable</span> : null}
          </p>
          <h3 className="text-base font-semibold text-slate-900">{listing.title}</h3>
          {location ? <p className="text-sm text-slate-600">{location}</p> : null}
          <p className="text-sm text-slate-500">
            {[area, listing.bedrooms != null ? `${listing.bedrooms} beds` : null, listing.bathrooms != null ? `${listing.bathrooms} baths` : null]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
      </Link>
    </article>
  );
}
