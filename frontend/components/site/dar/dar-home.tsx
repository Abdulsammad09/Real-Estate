import { BadgeCheck, Handshake, MapPinned, ShieldCheck } from "lucide-react";
import { DarSearch } from "@/components/site/dar/dar-search";
import { MarlaCalculator } from "@/components/site/marla-calculator";
import { PropertyCard } from "@/components/site/property-card";
import { PropertyPhoto } from "@/components/site/property-photo";
import { SiteLink } from "@/components/site/site-path";
import { laravelUrl } from "@/lib/session";
import { metaGet } from "@/lib/property-search";
import { searchPublishedListings } from "@/lib/property-search";
import { getRequestHost, type SiteHomeData, type SiteListing } from "@/lib/site-api";

const reasons = [
  { title: "Verified listings", text: "Each home, apartment and plot is reviewed before it appears in search.", icon: BadgeCheck },
  { title: "Local agents", text: "Speak with an agent who knows the city, society and current asking prices.", icon: Handshake },
  { title: "Clear PKR pricing", text: "Prices are shown in Lakh and Crore, with area in Marla, Kanal or Sq.ft.", icon: ShieldCheck },
  { title: "Buy, sell and rent", text: "Search for a home, list a property, or find a rental in one place.", icon: MapPinned },
];

type Agent = { id: number; name: string; phone: string | null; city: string | null; bio: string | null; role: string };

function coverOf(listing: SiteListing | undefined) {
  return listing?.cover_image ?? listing?.images?.[0] ?? null;
}

export async function DarHome({ data }: { data: SiteHomeData }) {
  const { settings, featured, latest, counts_by_area: countsByArea } = data;
  const catalog = [...featured, ...latest];
  const hero = coverOf(featured[0] ?? latest[0]);
  const [cities, types, allListings, plotListings, agentsResponse] = await Promise.all([
    metaGet<{ id: number; name: string; slug: string }>("cities"),
    metaGet<{ id: number; name: string; slug: string; category?: string }>("property-types"),
    searchPublishedListings({}),
    searchPublishedListings({ category: "plot" }),
    fetch(laravelUrl("/api/v1/site/agents"), {
      headers: { Accept: "application/json", "X-Tenant-Host": await getRequestHost() },
      cache: "no-store",
    }),
  ]);
  const agentsPayload = (await agentsResponse.json().catch(() => ({}))) as { data?: Agent[] };
  const agents = Array.isArray(agentsPayload.data) ? agentsPayload.data : [];
  const listingTotal = allListings.payload.meta?.total ?? catalog.length;
  const plotTotal = plotListings.payload.meta?.total ?? 0;
  const cityCards = cities
    .map((city) => {
      const count = countsByArea
        .filter((item) => item.city_slug === city.slug || item.city_name === city.name)
        .reduce((sum, item) => sum + item.count, 0);
      const match = catalog.find((listing) => listing.city?.slug === city.slug || listing.city?.name === city.name);
      return { ...city, count, photo: coverOf(match) };
    })
    .filter((city) => city.count > 0);
  const enabledTypes = settings.enabled_property_type_ids ?? [];
  const searchTypes = enabledTypes.length > 0 ? types.filter((type) => enabledTypes.includes(type.id)) : types;

  return (
    <main>
      <section className="relative isolate min-h-[28rem] overflow-hidden">
        {hero ? (
          <PropertyPhoto
            src={hero.url}
            medium={hero.medium_url}
            thumb={hero.thumb_url}
            alt="Dar Estates listing"
            priority
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 bg-[#07110c]" />
        )}
        <div className="absolute inset-0 bg-[#07110c]/78" />
        <div className="relative mx-auto max-w-6xl px-4 py-16 sm:py-24">
          <p className="text-sm font-medium tracking-wide text-[#d4af37]">Pakistan property search</p>
          <h1 className="mt-3 max-w-2xl text-4xl font-semibold tracking-tight text-white sm:text-5xl">
            Find a house, apartment or plot to buy or rent.
          </h1>
          <p className="mt-4 max-w-xl text-base text-white/85">
            Search trusted listings across Lahore, Karachi, Islamabad and more. Prices in PKR.
          </p>
          <div className="mt-8">
            <DarSearch cities={cities} types={searchTypes} />
          </div>
        </div>
      </section>

      <section className="border-b border-border bg-card">
        <div className="mx-auto grid max-w-6xl gap-4 px-4 py-8 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Listings", value: listingTotal },
            { label: "Cities", value: cityCards.length || cities.length },
            { label: "Plots", value: plotTotal },
            { label: "Agents", value: agents.length },
          ].map((stat) => (
            <div key={stat.label} className="rounded-2xl border border-border bg-background px-5 py-4">
              <p className="text-3xl font-semibold tracking-tight text-primary">{stat.value}</p>
              <p className="mt-1 text-sm text-muted-foreground">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">Featured properties</h2>
            <p className="mt-1 text-sm text-muted-foreground">Hand-picked homes and plots from our agents.</p>
          </div>
          <SiteLink href="/properties" className="text-sm font-medium text-primary hover:underline">
            View all
          </SiteLink>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((listing) => (
            <PropertyCard key={listing.id} listing={listing} />
          ))}
        </div>
      </section>

      {cityCards.length > 0 ? (
        <section className="bg-muted/60 py-16">
          <div className="mx-auto max-w-6xl px-4">
            <h2 className="text-2xl font-semibold tracking-tight">Browse by city</h2>
            <p className="mt-1 text-sm text-muted-foreground">Start with the city you want to live in.</p>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {cityCards.map((city) => (
                <SiteLink key={city.id} href={`/properties?city=${city.id}`} className="group relative overflow-hidden rounded-2xl">
                  <div className="relative aspect-[16/10] bg-muted">
                    {city.photo ? (
                      <PropertyPhoto
                        src={city.photo.url}
                        medium={city.photo.medium_url}
                        thumb={city.photo.thumb_url}
                        alt={city.name}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                    ) : null}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
                    <div className="absolute bottom-4 left-4 text-white">
                      <p className="text-lg font-semibold">{city.name}</p>
                      <p className="text-sm text-white/80">{city.count} listings</p>
                    </div>
                  </div>
                </SiteLink>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-2xl font-semibold tracking-tight">Why choose us</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {reasons.map((reason) => (
            <article key={reason.title} className="rounded-2xl border border-border bg-card p-5 shadow-sm">
              <reason.icon className="size-6 text-primary" />
              <h3 className="mt-4 font-semibold">{reason.title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{reason.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-2xl font-semibold tracking-tight">How buying and renting works</h2>
        <p className="mt-1 text-sm text-muted-foreground">A short path from search to a visit with a Dar Estates agent.</p>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {[
            { step: "1", title: "Search the city", text: "Filter by buy, rent or plot, then narrow by city, area, price and bedrooms." },
            { step: "2", title: "Read the listing", text: "Check the price in PKR, the area, the photos and the agent before you shortlist a home or plot." },
            { step: "3", title: "Ask for a visit", text: "Send an enquiry from the listing. The agent confirms the visit and the documents to bring." },
          ].map((item) => (
            <article key={item.step} className="rounded-2xl border border-border bg-card p-5 shadow-sm">
              <p className="text-sm font-semibold text-primary">Step {item.step}</p>
              <h3 className="mt-2 font-semibold">{item.title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{item.text}</p>
            </article>
          ))}
        </div>
      </section>

      <MarlaCalculator />

      {agents.length > 0 ? (
        <section className="bg-muted/60 py-16">
          <div className="mx-auto max-w-6xl px-4">
            <h2 className="text-2xl font-semibold tracking-tight">Meet our agents</h2>
            <p className="mt-1 text-sm text-muted-foreground">Talk to a local advisor before you visit.</p>
            <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {agents.map((agent) => (
                <article key={agent.id} className="rounded-2xl border border-border bg-card p-5 shadow-sm">
                  <SiteLink href={`/agents/${agent.id}`} className="font-semibold hover:text-primary">
                    {agent.name}
                  </SiteLink>
                  <p className="mt-1 text-sm text-muted-foreground">{agent.city || agent.role}</p>
                  {agent.phone ? <p className="mt-3 text-sm">{agent.phone}</p> : null}
                </article>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <section className="mx-auto max-w-6xl px-4 pb-4 pt-16">
        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-primary px-6 py-10 text-white sm:flex-row sm:items-center sm:px-10">
          <div>
            <h2 className="text-2xl font-semibold">List your property</h2>
            <p className="mt-2 max-w-xl text-sm text-white/80">
              Sell or rent your house, apartment or plot. Add the details in a few short steps.
            </p>
          </div>
          <SiteLink href="/contact" className="inline-flex h-11 items-center rounded-lg bg-gold px-5 text-sm font-medium text-[#1f1a08] hover:bg-[#b8921f]">
            Start listing
          </SiteLink>
        </div>
      </section>
    </main>
  );
}
