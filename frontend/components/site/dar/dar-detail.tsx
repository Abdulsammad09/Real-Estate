import { Bath, BedDouble, Calendar, Check, MapPin, Maximize, Phone } from "lucide-react";
import { DarEnquiry } from "@/components/site/dar/dar-enquiry";
import { DarGallery } from "@/components/site/dar/dar-gallery";
import { PropertyCard } from "@/components/site/property-card";
import { PropertyMap } from "@/components/site/property-map";
import { SiteLink } from "@/components/site/site-path";
import { formatArea, pricePerMarla, telHref, whatsappHref } from "@/lib/format";
import { resolveMapPoint } from "@/lib/map";
import { contactPhone, contactWhatsapp, isPlot, type PublicProperty } from "@/lib/public-site";
import { laravelUrl } from "@/lib/session";
import { getRequestHost, type SiteListing, type SiteSettings } from "@/lib/site-api";

function darPrice(amount: number | null, purpose: string): string {
  if (amount == null) return "Price on request";
  const suffix = purpose === "rent" ? " / month" : "";
  if (amount >= 10_000_000) return `PKR ${trim(amount / 10_000_000)} Crore${suffix}`;
  if (amount >= 100_000) return `PKR ${trim(amount / 100_000)} Lakh${suffix}`;
  return `PKR ${amount.toLocaleString("en-PK")}${suffix}`;
}

function trim(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
}

type Agent = {
  id: number;
  name: string;
  phone: string | null;
  whatsapp: string | null;
  city: string | null;
  bio: string | null;
  role: string;
};

export async function DarPropertyDetail({
  property,
  settings,
  similar,
}: {
  property: PublicProperty;
  settings: SiteSettings | null;
  similar: SiteListing[];
}) {
  const plot = isPlot(property);
  const location = property.address || [property.area?.name, property.city?.name].filter(Boolean).join(", ");
  const area = formatArea(property.area_value, property.area_unit);
  const perMarla = pricePerMarla(property.price, property.area_sqft, property.area_value, property.area_unit);
  const mapPoint = await resolveMapPoint(property);
  const listed = property.published_at
    ? new Date(property.published_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
    : null;
  let agent: Agent | null = null;
  if (property.agent?.id) {
    const response = await fetch(laravelUrl(`/api/v1/site/agents/${property.agent.id}`), {
      headers: { Accept: "application/json", "X-Tenant-Host": await getRequestHost() },
      cache: "no-store",
    });
    const payload = (await response.json().catch(() => ({}))) as { data?: Agent | { agent?: Agent } };
    const data = payload.data;
    agent = data && "agent" in data ? data.agent ?? null : (data as Agent | undefined) ?? null;
  }
  const phone = agent?.phone || contactPhone(settings?.phone, property);
  const whatsapp = agent?.whatsapp || contactWhatsapp(settings?.whatsapp, settings?.phone, property);
  const call = telHref(phone);
  const wa = whatsappHref(whatsapp);
  const facts = [
    property.bedrooms ? { icon: BedDouble, label: "Bedrooms", value: String(property.bedrooms) } : null,
    property.bathrooms ? { icon: Bath, label: "Bathrooms", value: String(property.bathrooms) } : null,
    area ? { icon: Maximize, label: "Area", value: area } : null,
    property.year_built ? { icon: Calendar, label: "Year built", value: String(property.year_built) } : null,
  ].filter(Boolean) as { icon: typeof BedDouble; label: string; value: string }[];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <nav className="mb-4 flex flex-wrap items-center gap-2 text-sm text-muted-foreground" aria-label="Breadcrumb">
        <SiteLink href="/" className="hover:text-primary">Home</SiteLink>
        <span>/</span>
        <SiteLink href="/properties" className="hover:text-primary">Properties</SiteLink>
        <span>/</span>
        <span className="text-foreground">{property.title}</span>
      </nav>

      <DarGallery
        images={
          property.images?.length
            ? property.images
            : property.cover_image
              ? [{
                  id: 0,
                  url: property.cover_image.url ?? null,
                  thumb_url: property.cover_image.thumb_url ?? null,
                  medium_url: property.cover_image.medium_url ?? null,
                  is_cover: true,
                }]
              : []
        }
        title={property.title}
      />

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap gap-2">
                <span className="rounded-md bg-primary px-2 py-0.5 text-xs font-medium text-primary-foreground">
                  {property.purpose === "rent" ? "For Rent" : "For Sale"}
                </span>
                {property.property_type?.name ? (
                  <span className="rounded-md bg-secondary px-2 py-0.5 text-xs font-medium text-secondary-foreground">{property.property_type.name}</span>
                ) : null}
              </div>
              <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">{property.title}</h1>
              <p className="mt-2 flex items-center gap-1 text-muted-foreground">
                <MapPin className="size-4" />
                {location || "Location on request"}
              </p>
            </div>
            <div className="text-right">
              <p className="text-3xl font-semibold text-primary">{darPrice(property.price, property.purpose)}</p>
              {perMarla ? <p className="mt-1 text-sm text-muted-foreground">{perMarla}</p> : null}
            </div>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {facts.map((fact) => (
              <div key={fact.label} className="rounded-xl border border-border bg-card px-4 py-3">
                <p className="flex items-center gap-2 text-xs uppercase tracking-wide text-muted-foreground">
                  <fact.icon className="size-4 text-primary" />
                  {fact.label}
                </p>
                <p className="mt-1 text-sm font-semibold">{fact.value}</p>
              </div>
            ))}
          </div>

          {plot ? (
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-border bg-card px-4 py-3 text-sm">
                <p className="text-xs uppercase tracking-wide text-muted-foreground">Size</p>
                <p className="mt-1 font-semibold">
                  {property.plot_width && property.plot_length ? `${property.plot_width} ft × ${property.plot_length} ft` : "On request"}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-card px-4 py-3 text-sm">
                <p className="text-xs uppercase tracking-wide text-muted-foreground">Corner plot</p>
                <p className="mt-1 font-semibold">{property.is_corner_plot ? "Yes" : "No"}</p>
              </div>
              <div className="rounded-xl border border-border bg-card px-4 py-3 text-sm">
                <p className="text-xs uppercase tracking-wide text-muted-foreground">Boundary wall</p>
                <p className="mt-1 font-semibold">{property.has_boundary_wall ? "Yes" : "No"}</p>
              </div>
            </div>
          ) : null}

          <section className="mt-8 rounded-2xl border border-border bg-card p-5">
            <h2 className="text-xl font-semibold">Description</h2>
            <p className="mt-3 text-sm leading-7 text-foreground/80">{property.description || "Description will be shared by the agent."}</p>
          </section>

          {property.amenities?.length ? (
            <section className="mt-6 rounded-2xl border border-border bg-card p-5">
              <h2 className="text-xl font-semibold">Amenities</h2>
              <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                {property.amenities.map((amenity) => (
                  <li key={amenity.id} className="flex items-center gap-2 text-sm">
                    <Check className="size-4 text-primary" />
                    {amenity.name}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {plot ? (
            <section className="mt-6 rounded-2xl border border-border bg-card p-5">
              <h2 className="text-xl font-semibold">What to check on this plot</h2>
              <ul className="mt-4 grid gap-2 text-sm leading-6 text-muted-foreground sm:grid-cols-2">
                <li>Confirm the marla size on the file before comparing this price with another plot.</li>
                <li>Check the frontage, road width and whether possession is available.</li>
                <li>Corner status: {property.is_corner_plot ? "this listing is marked as a corner plot." : "this listing is not marked as a corner plot."}</li>
                <li>Boundary wall: {property.has_boundary_wall ? "a boundary wall is listed." : "no boundary wall is listed."}</li>
              </ul>
            </section>
          ) : null}

          <section className="mt-6 rounded-2xl border border-border bg-card p-5">
            <h2 className="text-xl font-semibold">{plot ? "Where this plot sits" : "Location"}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{location || "Location on request"}</p>
            <div className="mt-3">
              {mapPoint ? (
                <PropertyMap point={mapPoint} title={property.title} />
              ) : (
                <p className="rounded-2xl border border-dashed border-border bg-muted px-4 py-8 text-sm text-muted-foreground">
                  A map needs a saved location or an address for this listing.
                </p>
              )}
            </div>
          </section>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border border-border bg-card p-5">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Asking price</p>
            <p className="mt-1 text-2xl font-semibold text-primary">{darPrice(property.price, property.purpose)}</p>
            {listed ? <p className="mt-2 text-sm text-muted-foreground">Listed {listed}</p> : null}
          </div>
          {agent || phone ? (
            <article className="rounded-2xl border border-border bg-card p-5 shadow-sm">
              <p className="font-semibold">{agent?.name || settings?.name || "Dar Estates"}</p>
              <p className="text-sm text-muted-foreground">{agent?.city || agent?.role || "Dar Estates"}</p>
              {agent?.bio ? <p className="mt-3 text-sm leading-6 text-muted-foreground">{agent.bio}</p> : null}
              <div className="mt-4 flex flex-wrap gap-2">
                {call ? (
                  <a href={call} className="inline-flex h-10 items-center gap-2 rounded-lg border border-border px-3 text-sm">
                    <Phone className="size-4" />
                    Call
                  </a>
                ) : null}
                {wa ? (
                  <a href={wa} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center rounded-lg bg-[#128C7E] px-3 text-sm text-white">
                    WhatsApp
                  </a>
                ) : null}
                {agent ? (
                  <SiteLink href={`/agents/${agent.id}`} className="inline-flex h-10 items-center rounded-lg px-3 text-sm hover:bg-muted">
                    View profile
                  </SiteLink>
                ) : null}
              </div>
            </article>
          ) : null}
          <DarEnquiry propertyId={property.id} propertyTitle={property.title} enabled={property.inquiry_enabled !== false && property.status !== "sold" && property.status !== "rented"} />
          <SiteLink href="/properties" className="block text-center text-sm font-medium text-primary hover:underline">
            Back to listings
          </SiteLink>
        </aside>
      </div>

      {similar.length > 0 ? (
        <section className="mt-14">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-2xl font-semibold">{plot ? "Similar plots" : "Similar properties"}</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {plot ? "Other plots, starting with the same city." : "Other listings of the same type, starting with the same city."}
              </p>
            </div>
            <SiteLink href="/properties" className="text-sm font-medium text-primary hover:underline">View all</SiteLink>
          </div>
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-3">
            {similar.slice(0, 3).map((item) => (
              <PropertyCard key={item.id} listing={item} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
