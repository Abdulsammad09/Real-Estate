import { Suspense } from "react";
import { PropertyCard } from "@/components/site/property-card";
import { telHref, whatsappHref } from "@/lib/format";
import { getSiteHome } from "@/lib/site-api";

async function AgencyHome() {
  const payload = await getSiteHome();

  if (payload.kind !== "ok") {
    return null;
  }

  const { settings, featured } = payload.data;
  const listings = featured.slice(0, 8);
  const call = telHref(settings.phone);
  const whatsapp = whatsappHref(settings.whatsapp);

  return (
    <main>
      <section className="text-white" style={{ background: `linear-gradient(135deg, var(--site-secondary), var(--site-primary))` }}>
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-16 sm:py-20">
          <p className="text-sm font-medium uppercase tracking-[0.2em] text-white/80">Welcome</p>
          <h1 className="max-w-3xl text-4xl font-semibold sm:text-5xl">{settings.name}</h1>
          <p className="max-w-2xl text-base leading-7 text-white/85">
            Browse featured homes, plots, and commercial listings from {settings.name}.
          </p>
          <div className="flex flex-wrap gap-3">
            {whatsapp ? (
              <a
                href={whatsapp}
                target="_blank"
                rel="noreferrer"
                className="rounded-full bg-white px-5 py-2.5 text-sm font-semibold"
                style={{ color: "var(--site-secondary)" }}
              >
                WhatsApp {settings.whatsapp}
              </a>
            ) : null}
            {call ? (
              <a href={call} className="rounded-full border border-white/40 px-5 py-2.5 text-sm font-semibold text-white">
                Call {settings.phone}
              </a>
            ) : null}
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 py-12">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold text-slate-900">Featured properties</h2>
            <p className="mt-1 text-sm text-slate-600">The 8 newest featured published listings.</p>
          </div>
        </div>
        {listings.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center text-slate-600">
            No featured listings are published yet.
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {listings.map((listing) => (
              <PropertyCard key={listing.id} listing={listing} />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

export default function AgencyHomePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-6xl px-4 py-12">
          <div className="h-10 w-64 animate-pulse rounded bg-slate-200" />
        </div>
      }
    >
      <AgencyHome />
    </Suspense>
  );
}
