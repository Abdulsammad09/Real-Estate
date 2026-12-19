import type { Metadata } from "next";
import { Suspense } from "react";
import { PropertyContact } from "@/components/site/property-contact";
import { PropertyGallery } from "@/components/site/property-gallery";
import { PropertyInquiry } from "@/components/site/property-inquiry";
import { StatusScreen } from "@/components/site/status-screen";
import { formatArea, formatPkr } from "@/lib/format";
import { contactPhone, contactWhatsapp, getPublicProperty, isPlot } from "@/lib/public-site";
import { getSiteSettings } from "@/lib/site-api";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const { property } = await getPublicProperty(slug);

  if (!property) {
    return { title: "Property not found" };
  }

  return {
    title: property.title,
    description: property.description ?? `${property.title} listing details.`,
  };
}

export default function PropertyDetailPage({ params }: PageProps) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <PropertyDetail params={params} />
    </Suspense>
  );
}

async function PropertyDetail({ params }: PageProps) {
  const { slug } = await params;
  const [{ property, status, message }, settingsPayload] = await Promise.all([
    getPublicProperty(slug),
    getSiteSettings(),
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
  const agencyName = settings?.name ?? "Agency";
  const plot = isPlot(property);
  const soldOrRented = property.status === "sold" || property.status === "rented";
  const location = [property.area?.name, property.city?.name].filter(Boolean).join(", ");
  const phone = contactPhone(settings?.phone, property);
  const whatsapp = contactWhatsapp(settings?.whatsapp, settings?.phone, property);
  const area = formatArea(property.area_value, property.area_unit);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "RealEstateListing",
    name: property.title,
    url: `/property/${property.slug}`,
    description: property.description,
    datePosted: property.published_at,
    offers: {
      "@type": "Offer",
      price: property.price,
      priceCurrency: "PKR",
      availability: property.status === "published" ? "https://schema.org/InStock" : "https://schema.org/SoldOut",
    },
  };

  return (
    <main className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-8 lg:grid-cols-[minmax(0,1.7fr)_minmax(18rem,0.9fr)]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <div className="flex flex-col gap-6">
        <PropertyGallery images={property.images ?? []} title={property.title} />

        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-slate-900 px-3 py-1 text-xs font-medium uppercase tracking-wide text-white">
              {property.purpose === "rent" ? "For rent" : "For sale"}
            </span>
            {soldOrRented ? (
              <span className="rounded-full bg-amber-500 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-white">
                {property.status === "rented" ? "Rented" : "Sold"}
              </span>
            ) : null}
            <span className="text-xs text-slate-500">{property.reference_code}</span>
          </div>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-900">{property.title}</h1>
          <p className="mt-2 text-slate-600">{location || property.address || "Location on request"}</p>
          <p className="mt-4 text-2xl font-semibold" style={{ color: "var(--site-primary)" }}>
            {property.price == null ? "Price on request" : formatPkr(property.price)}
            {property.price_negotiable ? <span className="ml-2 text-sm font-normal text-slate-500">Negotiable</span> : null}
          </p>
        </div>

        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Fact label="Type" value={property.property_type?.name ?? "—"} />
          <Fact label="Area" value={area ?? "Area on request"} />
          {!plot ? <Fact label="Bedrooms" value={property.bedrooms ?? "—"} /> : null}
          {!plot ? <Fact label="Bathrooms" value={property.bathrooms ?? "—"} /> : null}
          {!plot ? <Fact label="Floors" value={property.floors ?? "—"} /> : null}
          {!plot ? <Fact label="Furnished" value={property.furnished ?? "—"} /> : null}
          {property.year_built ? <Fact label="Year built" value={property.year_built} /> : null}
          {property.possession ? <Fact label="Possession" value={property.possession} /> : null}
        </dl>

        {property.description ? (
          <section>
            <h2 className="text-lg font-semibold text-slate-900">Description</h2>
            <p className="mt-2 whitespace-pre-wrap text-slate-700">{property.description}</p>
          </section>
        ) : null}

        <section>
          <h2 className="text-lg font-semibold text-slate-900">Amenities</h2>
          {property.amenities?.length ? (
            <ul className="mt-3 flex flex-wrap gap-2">
              {property.amenities.map((amenity) => (
                <li key={amenity.id} className="rounded-full bg-white px-3 py-1 text-sm text-slate-700 ring-1 ring-slate-200">
                  {amenity.name}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-slate-600">No amenities listed.</p>
          )}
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
      </aside>
    </main>
  );
}

function Fact({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-xl bg-white px-4 py-3 ring-1 ring-slate-200">
      <dt className="text-xs uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-1 font-medium capitalize text-slate-900">{value}</dd>
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="h-8 w-48 animate-pulse rounded bg-slate-200" />
      <div className="mt-6 aspect-[16/10] animate-pulse rounded-2xl bg-slate-200" />
    </div>
  );
}
