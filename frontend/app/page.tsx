import Image from "next/image";
import Link from "next/link";
import { Reveal } from "@/components/marketing/reveal";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const features = [
  ["Your own agency website", "Each agency gets a branded site with listings, inquiry, and WhatsApp."],
  ["A panel for the team", "Owners and agents manage drafts, publishing, and plan limits in one place."],
  ["Pakistan-ready listings", "Prices stay in whole rupees. Area converts marla, kanal, square feet, and square yards."],
  ["Manual billing, clear status", "Super admin activates plans. Expired agencies stay readable and cannot publish."],
];

const steps = [
  ["01", "Create the agency", "Super admin adds the agency, plan, and owner login."],
  ["02", "Add the listings", "The team saves drafts, publishes within the plan cap, and marks sale or rent outcomes."],
  ["03", "Share the website", "Buyers browse published homes and send an inquiry. No buyer account is required."],
];

export default function Home() {
  return (
    <div className="bg-[#f6f3ee] text-[#14211f]">
      <header className="sticky top-0 z-20 border-b border-black/5 bg-[#f6f3ee]/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <Link href="/" className="text-sm font-semibold tracking-wide">
            Real Estate SaaS
          </Link>
          <nav className="hidden items-center gap-6 text-sm text-[#3d4f4b] md:flex">
            <a href="#features">Features</a>
            <a href="#how">How it works</a>
            <a href="#sites">Websites</a>
          </nav>
          <div className="flex items-center gap-2">
            <Link href="/panel/login" className="rounded-lg px-3 py-2 text-sm hover:bg-black/5">
              Agency login
            </Link>
            <Link href="/admin/login" className="rounded-lg bg-[#0f6e6b] px-3 py-2 text-sm text-white hover:bg-[#0c5856]">
              Admin login
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-14 lg:grid-cols-[1.05fr_0.95fr] lg:py-20">
          <div className="animate-[rise_700ms_ease-out]">
            <Badge className="bg-[#0f6e6b] text-white">Built for Pakistani agencies</Badge>
            <h1 className="mt-5 max-w-xl text-4xl font-semibold tracking-tight text-[#10201d] md:text-6xl">
              One platform for every agency website and panel.
            </h1>
            <p className="mt-5 max-w-lg text-base leading-7 text-[#4b5d59] md:text-lg">
              Give each agency a public site, a listing panel, and a subscription the super admin can activate. Buyers browse, inquire, and call. Agencies run the inventory.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/admin/login" className="rounded-xl bg-[#0f6e6b] px-5 py-3 text-sm font-medium text-white shadow-lg shadow-[#0f6e6b]/20 transition hover:-translate-y-0.5">
                Open admin
              </Link>
              <a href="#features" className="rounded-xl border border-[#0f6e6b]/20 bg-white px-5 py-3 text-sm font-medium transition hover:-translate-y-0.5">
                See what agencies get
              </a>
            </div>
          </div>
          <div className="relative min-h-[420px] animate-[rise_900ms_ease-out]">
            <div className="absolute inset-0 overflow-hidden rounded-[2rem] shadow-2xl">
              <Image
                src="https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1800&q=80"
                alt="Modern house exterior"
                fill
                priority
                className="object-cover"
                sizes="(max-width: 1024px) 100vw, 50vw"
              />
            </div>
            <div className="absolute -bottom-5 left-5 right-5 rounded-2xl bg-white/95 p-4 shadow-xl backdrop-blur md:left-auto md:w-64">
              <p className="text-xs uppercase tracking-[0.18em] text-[#0f6e6b]">Live listing</p>
              <p className="mt-1 font-medium">10 marla house, Lahore</p>
              <p className="text-sm text-[#4b5d59]">PKR 18,500,000</p>
            </div>
          </div>
        </section>

        <section id="features" className="mx-auto max-w-6xl px-5 py-16">
          <Reveal>
            <p className="text-sm font-medium text-[#0f6e6b]">What the platform includes</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight">Agency websites, without a separate build for each one.</h2>
          </Reveal>
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {features.map(([title, copy]) => (
              <Reveal key={title}>
                <Card className="h-full bg-white">
                  <CardHeader>
                    <CardTitle>{title}</CardTitle>
                  </CardHeader>
                  <CardContent className="text-[#4b5d59]">{copy}</CardContent>
                </Card>
              </Reveal>
            ))}
          </div>
        </section>

        <section id="sites" className="bg-[#10201d] py-16 text-white">
          <div className="mx-auto grid max-w-6xl gap-4 px-5 md:grid-cols-3">
            {[
              ["https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1400&q=80", "Family homes"],
              ["https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1400&q=80", "City apartments"],
              ["https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1400&q=80", "Commercial space"],
            ].map(([src, label]) => (
              <Reveal key={label}>
                <figure className="group relative h-72 overflow-hidden rounded-3xl">
                  <Image src={src} alt={label} fill className="object-cover transition duration-700 group-hover:scale-105" sizes="(max-width: 768px) 100vw, 33vw" />
                  <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-4 text-sm">{label}</figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
        </section>

        <section id="how" className="mx-auto max-w-6xl px-5 py-16">
          <Reveal>
            <h2 className="text-3xl font-semibold tracking-tight">From agency setup to a published listing.</h2>
          </Reveal>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {steps.map(([number, title, copy]) => (
              <Reveal key={number}>
                <div className="rounded-3xl bg-white p-6 ring-1 ring-black/5">
                  <p className="text-sm text-[#0f6e6b]">{number}</p>
                  <h3 className="mt-3 text-xl font-semibold">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-[#4b5d59]">{copy}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 pb-20">
          <Reveal>
            <div className="overflow-hidden rounded-[2rem] bg-[#0f6e6b] px-6 py-12 text-white md:px-12">
              <h2 className="max-w-2xl text-3xl font-semibold tracking-tight">Start with the admin panel, then open the agency workspace.</h2>
              <p className="mt-3 max-w-xl text-white/80">Plans, agencies, master data, and listings are already managed from the same product.</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link href="/admin/login" className="rounded-xl bg-white px-5 py-3 text-sm font-medium text-[#0f6e6b]">
                  Super admin
                </Link>
                <Link href="/panel/login" className="rounded-xl border border-white/30 px-5 py-3 text-sm font-medium">
                  Agency panel
                </Link>
              </div>
            </div>
          </Reveal>
        </section>
      </main>

      <footer className="border-t border-black/5 px-5 py-8 text-sm text-[#4b5d59]">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <p>Real Estate SaaS</p>
          <p>Agency websites, listing panels, and manual subscriptions.</p>
        </div>
      </footer>
    </div>
  );
}
