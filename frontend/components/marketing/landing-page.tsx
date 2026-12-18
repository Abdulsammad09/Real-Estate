"use client";

import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useEffect, useRef, useState } from "react";

const photos = {
  hero: "https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=2400&q=80",
  villa: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1800&q=80",
  interior: "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1600&q=80",
  apartment: "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1600&q=80",
  street: "https://images.unsplash.com/photo-1449844908441-8829872d2607?auto=format&fit=crop&w=1600&q=80",
};

const features = [
  {
    title: "A public site for each agency",
    copy: "Listings, inquiry, and WhatsApp sit on the agency website. Buyers do not create an account.",
  },
  {
    title: "A panel the team can actually run",
    copy: "Owners see every listing. Agents see only the properties assigned to them. Drafts stay private until publish.",
  },
  {
    title: "Area and price the way Pakistan lists them",
    copy: "Prices are whole rupees. Area is stored in marla, kanal, square feet, or square yards and converted for search.",
  },
  {
    title: "Sale and rent stay consistent",
    copy: "A sale listing can be marked sold. A rent listing can be marked rented. The other pair is refused.",
  },
  {
    title: "Plans with a real listing cap",
    copy: "Published, sold, and rented listings count toward the plan. Drafts and archived listings do not.",
  },
  {
    title: "Master data the platform controls",
    copy: "Cities, areas, property types, and amenities come from the admin catalog. An agency can request a missing area.",
  },
];

const steps = [
  ["01", "Open the agency", "The platform team creates the agency, assigns a plan, and gives the owner a login."],
  ["02", "Prepare the inventory", "The team saves drafts, adds location and area, and publishes only when the listing is complete."],
  ["03", "Send buyers to the site", "Published homes appear on the agency website. Sold and rented listings stay visible with a badge, and inquiry turns off."],
];

const faqs = [
  ["Who can log in?", "Super admin logs in on the admin host. An agency owner or agent logs in only for that agency. Buyers do not get accounts in this phase."],
  ["What happens when a subscription expires?", "The public website shows as unavailable. The panel can still be read, and writes are blocked until the plan is active again."],
  ["Can an agency add a new area?", "Yes. The agency sends an area request. A super admin approves it, and the area joins the shared catalog."],
  ["How is marla calculated?", "The default is 225 square feet per marla, and the figure lives in configuration. One kanal is 20 marla. One square yard is 9 square feet."],
  ["Does a pending agency get a public site?", "A pending agency can save drafts in the panel. The public page stays on Coming soon until the agency is activated."],
];

export function LandingPage() {
  const reduceMotion = useReducedMotion();
  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ["start start", "end start"] });
  const imageY = useTransform(scrollYProgress, [0, 1], reduceMotion ? [0, 0] : [0, 80]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState(0);

  return (
    <div className="bg-[#f3eee6] font-[family-name:var(--font-landing)] text-[#1c1915]">
      <header className="sticky top-0 z-30 border-b border-[#1c1915]/10 bg-[#f3eee6]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <Link href="/" className="font-[family-name:var(--font-display)] text-xl tracking-tight">
            Real Estate SaaS
          </Link>
          <nav className="hidden items-center gap-7 text-sm text-[#5c564e] lg:flex">
            <a href="#features" className="transition hover:text-[#1c1915]">Features</a>
            <a href="#how" className="transition hover:text-[#1c1915]">How it works</a>
            <a href="#pricing" className="transition hover:text-[#1c1915]">Pricing</a>
            <a href="#faq" className="transition hover:text-[#1c1915]">FAQ</a>
          </nav>
          <div className="hidden items-center gap-3 lg:flex">
            <Link href="/panel/login" className="text-sm text-[#1c1915] transition hover:text-[#8a4b32]">
              Agency login
            </Link>
            <Link href="/admin/login" className="rounded-full bg-[#1f3a34] px-4 py-2 text-sm text-[#f3eee6] transition hover:bg-[#18302b]">
              Admin login
            </Link>
          </div>
          <button
            type="button"
            className="rounded-full border border-[#1c1915]/15 px-3 py-1.5 text-sm lg:hidden"
            onClick={() => setMenuOpen((open) => !open)}
            aria-expanded={menuOpen}
          >
            Menu
          </button>
        </div>
        <AnimatePresence>
          {menuOpen ? (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden border-t border-[#1c1915]/10 lg:hidden"
            >
              <div className="flex flex-col gap-3 px-5 py-4 text-sm">
                <a href="#features" onClick={() => setMenuOpen(false)}>Features</a>
                <a href="#how" onClick={() => setMenuOpen(false)}>How it works</a>
                <a href="#pricing" onClick={() => setMenuOpen(false)}>Pricing</a>
                <a href="#faq" onClick={() => setMenuOpen(false)}>FAQ</a>
                <Link href="/panel/login">Agency login</Link>
                <Link href="/admin/login">Admin login</Link>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </header>

      <main>
        <section ref={heroRef} className="relative overflow-hidden">
          <div className="mx-auto grid max-w-6xl items-end gap-10 px-5 pb-16 pt-12 lg:grid-cols-[1.05fr_0.95fr] lg:pb-24 lg:pt-16">
            <motion.div
              initial={reduceMotion ? false : { opacity: 0.01, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            >
              <p className="text-xs font-medium uppercase tracking-[0.22em] text-[#8a4b32]">For agencies listing in Pakistan</p>
              <h1 className="mt-5 max-w-xl font-[family-name:var(--font-display)] text-5xl leading-[0.95] tracking-tight md:text-7xl">
                The agency website and the listing desk, in one place.
              </h1>
              <p className="mt-6 max-w-lg text-base leading-7 text-[#5c564e] md:text-lg">
                Each agency gets a public site and a panel. Owners publish homes for sale or rent, agents work their own listings, and buyers inquire without signing up.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/admin/login" className="rounded-full bg-[#8a4b32] px-5 py-3 text-sm font-medium text-white transition hover:-translate-y-0.5 hover:bg-[#733e29]">
                  Open the admin
                </Link>
                <a href="#pricing" className="rounded-full border border-[#1c1915]/15 bg-white/70 px-5 py-3 text-sm font-medium transition hover:-translate-y-0.5">
                  See the current plan
                </a>
              </div>
            </motion.div>

            <motion.div
              className="relative min-h-[460px]"
              initial={reduceMotion ? false : { opacity: 0.01, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="absolute inset-0 overflow-hidden rounded-[2rem]">
                <motion.div className="absolute inset-[-8%]" style={{ y: imageY }}>
                  <Image src={photos.hero} alt="Contemporary residence with a pool at dusk" fill priority className="object-cover" sizes="(max-width: 1024px) 100vw, 46vw" />
                </motion.div>
                <div className="absolute inset-0 bg-gradient-to-t from-[#1c1915]/55 via-transparent to-[#1c1915]/10" />
              </div>
              <div className="absolute bottom-5 left-5 right-5 rounded-2xl border border-white/30 bg-[#f3eee6]/92 p-4 shadow-2xl backdrop-blur md:left-auto md:w-72">
                <p className="text-[11px] uppercase tracking-[0.18em] text-[#8a4b32]">Published listing</p>
                <p className="mt-1 font-[family-name:var(--font-display)] text-2xl">10 marla, Lahore</p>
                <p className="text-sm text-[#5c564e]">Sale · PKR 18,500,000 · 2,250 sq ft</p>
              </div>
            </motion.div>
          </div>
        </section>

        <section className="border-y border-[#1c1915]/10 bg-[#1f3a34] text-[#f3eee6]">
          <div className="mx-auto grid max-w-6xl grid-cols-2 gap-8 px-5 py-10 lg:grid-cols-4">
            <Stat value={7} label="Cities in the starting catalog" />
            <Stat value={9} label="Property types, including plots" />
            <Stat value={4} label="Area units, converted to sq ft" />
            <Stat value={3} label="Roles: admin, owner, agent" />
          </div>
        </section>

        <section id="features" className="mx-auto max-w-6xl px-5 py-20">
          <Reveal>
            <p className="text-xs font-medium uppercase tracking-[0.22em] text-[#8a4b32]">What the product does</p>
            <h2 className="mt-3 max-w-2xl font-[family-name:var(--font-display)] text-4xl tracking-tight md:text-5xl">
              Built around how a Pakistani agency already works.
            </h2>
          </Reveal>
          <div className="mt-12 grid gap-px overflow-hidden rounded-[1.75rem] bg-[#1c1915]/10 md:grid-cols-2">
            {features.map((feature, index) => (
              <Reveal key={feature.title} delay={index * 0.05}>
                <article className="h-full bg-[#f3eee6] p-7 transition hover:bg-white">
                  <p className="text-sm text-[#8a4b32]">0{index + 1}</p>
                  <h3 className="mt-4 font-[family-name:var(--font-display)] text-2xl">{feature.title}</h3>
                  <p className="mt-3 max-w-md text-sm leading-6 text-[#5c564e]">{feature.copy}</p>
                </article>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="bg-[#1c1915] py-6 text-[#f3eee6]">
          <div className="mx-auto grid max-w-6xl gap-4 px-5 md:grid-cols-12">
            <PhotoCard className="h-72 md:col-span-7 md:h-[460px]" src={photos.villa} alt="House with a lit entrance at dusk" label="Family houses" />
            <div className="grid gap-4 md:col-span-5">
              <PhotoCard className="h-56 md:h-[222px]" src={photos.interior} alt="Living room with natural light" label="Interiors buyers ask about" />
              <PhotoCard className="h-56 md:h-[222px]" src={photos.apartment} alt="Apartment living space" label="Flats and portions" />
            </div>
          </div>
        </section>

        <section id="how" className="mx-auto max-w-6xl px-5 py-20">
          <Reveal>
            <p className="text-xs font-medium uppercase tracking-[0.22em] text-[#8a4b32]">How it works</p>
            <h2 className="mt-3 font-[family-name:var(--font-display)] text-4xl tracking-tight md:text-5xl">Three steps from setup to a live listing.</h2>
          </Reveal>
          <div className="mt-12 grid gap-6 lg:grid-cols-3">
            {steps.map(([number, title, copy], index) => (
              <Reveal key={number} delay={index * 0.08}>
                <article className="border-t border-[#1c1915]/15 pt-6">
                  <p className="font-[family-name:var(--font-display)] text-4xl text-[#8a4b32]">{number}</p>
                  <h3 className="mt-4 text-xl font-medium">{title}</h3>
                  <p className="mt-3 text-sm leading-6 text-[#5c564e]">{copy}</p>
                </article>
              </Reveal>
            ))}
          </div>
        </section>

        <section id="pricing" className="bg-[#ebe4d8] py-20">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 lg:grid-cols-[0.9fr_1.1fr]">
            <Reveal>
              <p className="text-xs font-medium uppercase tracking-[0.22em] text-[#8a4b32]">Current plan</p>
              <h2 className="mt-3 font-[family-name:var(--font-display)] text-4xl tracking-tight md:text-5xl">Starter is the plan on the books today.</h2>
              <p className="mt-4 max-w-md text-sm leading-6 text-[#5c564e]">
                Billing is manual. The super admin activates a subscription after payment. More plans can be added from the admin panel without changing the agency websites.
              </p>
            </Reveal>
            <Reveal delay={0.08}>
              <div className="rounded-[1.75rem] bg-[#1f3a34] p-8 text-[#f3eee6] shadow-xl">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="text-sm text-[#d7c4b4]">Starter</p>
                    <p className="mt-2 font-[family-name:var(--font-display)] text-5xl">PKR 5,000</p>
                    <p className="mt-1 text-sm text-[#d7c4b4]">per month · PKR 50,000 yearly</p>
                  </div>
                  <span className="w-fit rounded-full border border-white/20 px-3 py-1 text-xs">Manual activation</span>
                </div>
                <ul className="mt-8 grid gap-3 text-sm text-[#f3eee6]/90">
                  <li>Up to 20 published, sold, or rented listings</li>
                  <li>Up to 3 agents</li>
                  <li>10 images per listing when media is enabled</li>
                  <li>Custom domain is not included on this plan</li>
                </ul>
                <Link href="/admin/login" className="mt-8 inline-flex rounded-full bg-[#f3eee6] px-5 py-3 text-sm font-medium text-[#1f3a34] transition hover:-translate-y-0.5">
                  Activate from admin
                </Link>
              </div>
            </Reveal>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-20">
          <Reveal>
            <p className="text-xs font-medium uppercase tracking-[0.22em] text-[#8a4b32]">On the agency floor</p>
            <h2 className="mt-3 max-w-2xl font-[family-name:var(--font-display)] text-4xl tracking-tight">The jobs this product is written for.</h2>
          </Reveal>
          <div className="mt-10 grid gap-4 lg:grid-cols-3">
            {[
              ["Owner", "I need every listing in one panel, and a site I can send to a buyer on WhatsApp the same day."],
              ["Agent", "I should only see the homes assigned to me, and I should not be able to publish past the plan cap."],
              ["Buyer", "I want the price, the area in marla, and a way to call. I do not want another account."],
            ].map(([role, quote], index) => (
              <Reveal key={role} delay={index * 0.06}>
                <blockquote className="flex h-full flex-col justify-between rounded-[1.5rem] bg-white p-6 ring-1 ring-[#1c1915]/8">
                  <p className="font-[family-name:var(--font-display)] text-2xl leading-snug">“{quote}”</p>
                  <footer className="mt-6 text-sm text-[#8a4b32]">{role}</footer>
                </blockquote>
              </Reveal>
            ))}
          </div>
        </section>

        <section id="faq" className="mx-auto max-w-3xl px-5 pb-20">
          <Reveal>
            <h2 className="font-[family-name:var(--font-display)] text-4xl tracking-tight">Questions agencies ask first.</h2>
          </Reveal>
          <div className="mt-8 divide-y divide-[#1c1915]/10 border-y border-[#1c1915]/10">
            {faqs.map(([question, answer], index) => {
              const open = openFaq === index;
              return (
                <div key={question}>
                  <button
                    type="button"
                    className="flex w-full items-center justify-between gap-4 py-5 text-left"
                    onClick={() => setOpenFaq(open ? -1 : index)}
                    aria-expanded={open}
                  >
                    <span className="font-medium">{question}</span>
                    <span className="text-[#8a4b32]">{open ? "–" : "+"}</span>
                  </button>
                  <AnimatePresence initial={false}>
                    {open ? (
                      <motion.p
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden pb-5 text-sm leading-6 text-[#5c564e]"
                      >
                        {answer}
                      </motion.p>
                    ) : null}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </section>

        <section className="px-5 pb-16">
          <Reveal>
            <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[2rem]">
              <Image src={photos.street} alt="Residential street with houses" fill className="object-cover" sizes="100vw" />
              <div className="absolute inset-0 bg-[#1c1915]/70" />
              <div className="relative px-6 py-16 text-[#f3eee6] md:px-14">
                <h2 className="max-w-2xl font-[family-name:var(--font-display)] text-4xl tracking-tight md:text-5xl">
                  Put the catalog, the plan, and the agency login in place.
                </h2>
                <p className="mt-4 max-w-xl text-sm leading-6 text-[#f3eee6]/80">
                  Super admin manages agencies and plans. The agency team manages listings. The public site is what the buyer sees.
                </p>
                <div className="mt-8 flex flex-wrap gap-3">
                  <Link href="/admin/login" className="rounded-full bg-[#f3eee6] px-5 py-3 text-sm font-medium text-[#1c1915]">
                    Super admin
                  </Link>
                  <Link href="/panel/login" className="rounded-full border border-white/30 px-5 py-3 text-sm font-medium">
                    Agency panel
                  </Link>
                </div>
              </div>
            </div>
          </Reveal>
        </section>
      </main>

      <footer className="border-t border-[#1c1915]/10 px-5 py-10">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="font-[family-name:var(--font-display)] text-2xl">Real Estate SaaS</p>
            <p className="mt-2 max-w-sm text-sm leading-6 text-[#5c564e]">Agency websites, listing panels, and subscriptions for teams selling and renting property in Pakistan.</p>
          </div>
          <div className="flex flex-wrap gap-5 text-sm text-[#5c564e]">
            <a href="#features">Features</a>
            <a href="#pricing">Pricing</a>
            <Link href="/panel/login">Agency login</Link>
            <Link href="/admin/login">Admin login</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

function Reveal({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.65, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [shown, setShown] = useState(0);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const node = ref.current;
    if (!node) {
      return;
    }
    if (reduceMotion) {
      setShown(value);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) {
        return;
      }
      const start = performance.now();
      const tick = (now: number) => {
        const progress = Math.min((now - start) / 900, 1);
        setShown(Math.round(value * progress));
        if (progress < 1) {
          requestAnimationFrame(tick);
        }
      };
      requestAnimationFrame(tick);
      observer.disconnect();
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [reduceMotion, value]);

  return (
    <div>
      <p ref={ref} className="font-[family-name:var(--font-display)] text-5xl">{shown}</p>
      <p className="mt-2 max-w-[12rem] text-sm leading-5 text-[#f3eee6]/75">{label}</p>
    </div>
  );
}

function PhotoCard({ src, alt, label, className }: { src: string; alt: string; label: string; className?: string }) {
  return (
    <figure className={`group relative overflow-hidden rounded-[1.4rem] ${className ?? ""}`}>
      <Image src={src} alt={alt} fill className="object-cover transition duration-700 group-hover:scale-105" sizes="(max-width: 768px) 100vw, 50vw" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#1c1915]/85 via-[#1c1915]/15 to-transparent" />
      <figcaption className="absolute bottom-4 left-4 text-sm text-[#f3eee6]">{label}</figcaption>
    </figure>
  );
}
