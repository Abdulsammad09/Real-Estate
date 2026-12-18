"use client";

import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { photos } from "./photos";
import {
  CtaReveal,
  FactsReveal,
  FaqReveal,
  FilmReveal,
  GalleryReveal,
  MeasureReveal,
  PlanLift,
  PricingReveal,
  RoleReveal,
  StepReveal,
  StickyFeatureReveal,
} from "./reveal";

const cities = ["Lahore", "Karachi", "Islamabad", "Rawalpindi", "Faisalabad", "Multan", "Peshawar"];

const inventory = [
  { src: photos.villa, alt: "Modern house with a lawn and a lit dining room", label: "House", note: "Sale or rent" },
  { src: photos.apartment, alt: "Apartment living room with a sofa and plants", label: "Flat", note: "One unit" },
  { src: photos.living, alt: "Open living room with tall windows", label: "Upper Portion", note: "Listed on its own" },
  { src: photos.suburban, alt: "House with a wraparound porch and a lawn", label: "Farm House", note: "Larger plot" },
  { src: photos.plot, alt: "Open field at sunset", label: "Plot", note: "No beds or baths" },
  { src: photos.commercialSite, alt: "Construction site with workers on a concrete deck", label: "Commercial Plot", note: "Commercial land" },
  { src: photos.shop, alt: "Clothing shop interior with hanging lights", label: "Shop", note: "Street unit" },
  { src: photos.office, alt: "Office meeting room with a long table", label: "Office", note: "Workspace" },
  { src: photos.tower, alt: "Apartment building with balconies", label: "Building", note: "Whole building" },
];

const features = [
  {
    title: "Each agency gets a public site",
    copy: "Published homes sit on the agency website with inquiry and WhatsApp. Buyers do not create an account.",
    photo: photos.street,
    alt: "Residential street lined with houses",
    caption: "The street a buyer actually browses",
  },
  {
    title: "Owners see the full desk",
    copy: "An agency owner sees every listing. An agent sees only the properties assigned to them. Drafts stay private until publish.",
    photo: photos.livingWarm,
    alt: "Furnished living room with warm light",
    caption: "The room the team is selling",
  },
  {
    title: "Area the way Pakistan lists it",
    copy: "Price is a whole rupee amount. Area is marla, kanal, square feet, or square yards, stored with a square-foot figure for search.",
    photo: photos.plot,
    alt: "Open field used here as a plot listing",
    caption: "A plot is still a listing",
  },
  {
    title: "Sale and rent stay apart",
    copy: "A sale listing can be marked sold. A rent listing can be marked rented. The crossed pair is refused.",
    photo: photos.keys,
    alt: "House keys beside a small model house",
    caption: "Sold and rented stay visible, inquiry turns off",
  },
  {
    title: "The plan has a real listing cap",
    copy: "Published, sold, and rented listings count toward the plan. Drafts and archived listings do not.",
    photo: photos.apartmentWide,
    alt: "Bright apartment interior",
    caption: "Each live listing uses a slot",
  },
  {
    title: "The catalog is shared",
    copy: "Cities, areas, property types, and amenities come from the admin catalog. An agency can request a missing area.",
    photo: photos.rowHouses,
    alt: "Row of brick houses on a residential street",
    caption: "Seven cities in the starting catalog",
  },
];

const steps = [
  {
    number: "01",
    title: "Open the agency",
    copy: "The platform team creates the agency, assigns a plan, and gives the owner a login. A pending agency can save drafts. The public page stays on Coming soon until activation.",
    photo: photos.contemporary,
    alt: "Contemporary house exterior",
  },
  {
    number: "02",
    title: "Prepare the inventory",
    copy: "The team saves drafts, adds city, area, and the area unit, then publishes only when the listing is complete. Plots hide beds, baths, floors, and furnished.",
    photo: photos.kitchenStone,
    alt: "White kitchen with a stone island and wood stools",
  },
  {
    number: "03",
    title: "Send buyers to the site",
    copy: "Published homes appear on the agency website. Sold and rented listings stay visible with a badge. Inquiry turns off on those listings.",
    photo: photos.duskHouse,
    alt: "White house with a pool and a curved water feature",
  },
];

const gallery = [
  [photos.familyHouse, "Family house lit at night", "Night exterior"],
  [photos.nightExterior, "House and pool photographed at night", "Night pool"],
  [photos.duskFacade, "Dark modern house with a lit entrance", "Dusk facade"],
  [photos.porchHouse, "House entrance at dusk", "Dusk porch"],
  [photos.bedroom, "Bedroom with daylight and plants", "Bedroom"],
  [photos.kitchenOpen, "Open kitchen with a white island", "Kitchen"],
  [photos.apartmentRoom, "Apartment living room with balcony doors", "Flat interior"],
  [photos.lounge, "Lounge with a fireplace", "Lounge"],
  [photos.whiteHouse, "White house with a pool and palms", "Pool house"],
  [photos.cottage, "Small red house on open ground", "Cottage"],
] as const;

const faqs = [
  ["Who can log in?", "Super admin logs in on the admin host. An agency owner or agent logs in only for that agency. Buyers do not get accounts in this phase."],
  ["What happens when a subscription expires?", "The public website shows as unavailable. The panel can still be read, and writes are blocked until the plan is active again."],
  ["Can an agency add a new area?", "Yes. The agency sends an area request. A super admin approves it, and the area joins the shared catalog."],
  ["How is marla calculated?", "The default is 225 square feet per marla, and the figure lives in configuration. One kanal is 20 marla. One square yard is 9 square feet."],
  ["Does a pending agency get a public site?", "A pending agency can save drafts in the panel. The public page stays on Coming soon until the agency is activated."],
  ["What does Starter include?", "PKR 5,000 a month, or PKR 50,000 a year. Up to 20 published, sold, or rented listings, 3 agents, and 10 images per listing when media is enabled. A custom domain is not included."],
];

const nav = [
  ["#inventory", "Inventory"],
  ["#features", "The product"],
  ["#how", "How it works"],
  ["#pricing", "Pricing"],
  ["#faq", "FAQ"],
] as const;

export function LandingPage() {
  const reduceMotion = useReducedMotion();
  const heroPhotoRef = useRef<HTMLDivElement>(null);
  const ctaRef = useRef<HTMLElement>(null);
  const { scrollYProgress: heroProgress } = useScroll({ target: heroPhotoRef, offset: ["start start", "end start"] });
  const { scrollYProgress: ctaProgress } = useScroll({ target: ctaRef, offset: ["start end", "end start"] });
  const heroY = useTransform(heroProgress, [0, 1], reduceMotion ? [0, 0] : [0, 48]);
  const ctaY = useTransform(ctaProgress, [0, 1], reduceMotion ? [0, 0] : [-28, 28]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState(-1);
  const [activeFeature, setActiveFeature] = useState(0);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  const feature = features[activeFeature];

  return (
    <div className="bg-[#f3eee6] font-[family-name:var(--font-landing)] text-[#1a1714]">
      <style>{`
        @keyframes landing-hero-shift {
          from { transform: translateY(10px); }
          to { transform: translateY(0); }
        }
        .landing-hero-shift { animation: landing-hero-shift 0.7s cubic-bezier(0.22, 1, 0.36, 1) both; }
        @media (prefers-reduced-motion: reduce) {
          .landing-hero-shift { animation: none; }
        }
      `}</style>

      <header className="sticky top-0 z-40 border-b border-[#1a1714]/10 bg-[#f3eee6]/95">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <Link href="/" className="min-w-0">
            <span className="block font-[family-name:var(--font-display)] text-[1.35rem] leading-none tracking-tight sm:text-2xl">
              Real Estate SaaS
            </span>
            <span className="mt-1 hidden text-[11px] uppercase tracking-[0.2em] text-[#7a4a32] sm:block">
              Agency sites for Pakistan
            </span>
          </Link>
          <nav className="hidden items-center gap-7 text-sm text-[#5a534b] xl:flex">
            {nav.map(([href, label]) => (
              <a key={href} href={href} className="transition hover:text-[#1a1714]">
                {label}
              </a>
            ))}
          </nav>
          <div className="hidden items-center gap-3 xl:flex">
            <Link href="/panel/login" className="text-sm text-[#1a1714] transition hover:text-[#a24b2d]">
              Agency login
            </Link>
            <Link href="/admin/login" className="bg-[#24352f] px-4 py-2 text-sm text-[#f3eee6] transition hover:bg-[#1b2824]">
              Admin login
            </Link>
          </div>
          <button
            type="button"
            className="border border-[#1a1714]/20 px-3 py-1.5 text-sm xl:hidden"
            onClick={() => setMenuOpen((open) => !open)}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
          >
            {menuOpen ? "Close" : "Menu"}
          </button>
        </div>
        <AnimatePresence>
          {menuOpen ? (
            <motion.div
              id="mobile-menu"
              initial={reduceMotion ? false : { height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={reduceMotion ? undefined : { height: 0, opacity: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden border-t border-[#1a1714]/10 xl:hidden"
            >
              <div className="flex flex-col gap-1 px-4 py-4 text-base">
                {nav.map(([href, label]) => (
                  <a
                    key={href}
                    href={href}
                    className="py-2"
                    onClick={(event) => {
                      event.preventDefault();
                      setMenuOpen(false);
                      window.setTimeout(() => {
                        document.querySelector(href)?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
                        history.replaceState(null, "", href);
                      }, reduceMotion ? 0 : 280);
                    }}
                  >
                    {label}
                  </a>
                ))}
                <Link href="/panel/login" className="py-2" onClick={() => setMenuOpen(false)}>
                  Agency login
                </Link>
                <Link href="/admin/login" className="py-2" onClick={() => setMenuOpen(false)}>
                  Admin login
                </Link>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </header>

      <main>
        <section className="grid min-h-[calc(100svh-4.5rem)] lg:grid-cols-[1.15fr_0.85fr]">
          <div ref={heroPhotoRef} className="relative min-h-[52svh] overflow-hidden bg-[#1a1714] lg:min-h-full">
            <motion.div className="absolute inset-[-6%]" style={{ y: heroY }}>
              <Image
                src={photos.hero}
                alt="Contemporary residence with a pool and a wood-lined terrace"
                fill
                priority
                className="object-cover object-[center_40%]"
                sizes="(max-width: 1024px) 100vw, 58vw"
              />
            </motion.div>
            <p className="absolute right-4 top-4 max-w-xs bg-[#1a1714]/78 px-3 py-2 text-sm text-[#f3eee6]">
              Pool and terrace. The public listing still needs a city, an area unit, and a whole-rupee price.
            </p>
          </div>
          <div className="flex flex-col justify-center px-5 py-12 sm:px-10 lg:px-14">
            <p className="landing-hero-shift text-[11px] font-medium uppercase tracking-[0.24em] text-[#a24b2d]">
              Multi-tenant listing software · Pakistan
            </p>
            <h1 className="landing-hero-shift mt-5 font-[family-name:var(--font-display)] text-[2.6rem] leading-[0.94] tracking-tight sm:text-5xl lg:text-[4.4rem]">
              The house on the site.
              <span className="mt-2 block italic text-[#7a4a32]">The desk behind it.</span>
            </h1>
            <p className="mt-6 max-w-md text-base leading-7 text-[#5a534b]">
              Each agency gets a public website and a panel. Owners publish homes for sale or rent, agents work only their assigned listings, and buyers inquire without signing up.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/admin/login" className="bg-[#a24b2d] px-5 py-3 text-sm font-medium text-white transition hover:bg-[#8a3e25]">
                Open the admin
              </Link>
              <a href="#pricing" className="border border-[#1a1714]/20 px-5 py-3 text-sm font-medium transition hover:bg-white">
                See Starter pricing
              </a>
            </div>
            <div className="mt-10 flex items-end gap-4 border-t border-[#1a1714]/10 pt-5">
              <div className="relative hidden h-24 w-36 overflow-hidden sm:block">
                <Image src={photos.heroDetail} alt="Living room with natural light" fill className="object-cover" sizes="144px" />
              </div>
              <p className="max-w-xs text-sm leading-6 text-[#5a534b]">
                Interior buyers ask about, after the marla and the price are already on the page.
              </p>
            </div>
          </div>
        </section>

        <section className="border-y border-[#1a1714]/10 bg-[#24352f] text-[#f3eee6]">
          <div className="mx-auto flex max-w-[1440px] flex-wrap gap-x-8 gap-y-2 px-4 py-4 text-sm uppercase tracking-[0.2em] sm:px-6">
            {cities.map((city) => (
              <span key={city}>{city}</span>
            ))}
          </div>
        </section>

        <section className="mx-auto grid max-w-[1440px] lg:grid-cols-[1.2fr_0.8fr]">
          <div className="relative min-h-[320px] lg:min-h-[520px]">
            <Image src={photos.rowHouses} alt="Row of brick houses on a residential street" fill className="object-cover" sizes="(max-width: 1024px) 100vw, 60vw" />
            <p className="absolute bottom-4 left-14 bg-[#1a1714]/80 px-3 py-2 text-sm text-[#f3eee6] sm:left-4">
              Starting catalog. Seven cities, from Lahore to Peshawar.
            </p>
          </div>
          <div className="flex flex-col justify-center bg-[#ebe3d6] px-5 py-12 sm:px-10">
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#a24b2d]">What the platform already knows</p>
            <h2 className="mt-3 font-[family-name:var(--font-display)] text-4xl tracking-tight">The catalog, in four numbers.</h2>
            <dl className="mt-8 divide-y divide-[#1a1714]/10">
              {[
                ["7", "Cities in the starting catalog"],
                ["9", "Property types, including plots and shops"],
                ["4", "Area units, converted to square feet"],
                ["3", "Roles: super admin, agency owner, agent"],
              ].map(([value, label], index) => (
                <FactsReveal key={label} index={index}>
                  <div className="flex items-baseline justify-between gap-6 py-4">
                    <dt className="font-[family-name:var(--font-display)] text-4xl">{value}</dt>
                    <dd className="max-w-[14rem] text-right text-sm leading-5 text-[#5a534b]">{label}</dd>
                  </div>
                </FactsReveal>
              ))}
            </dl>
          </div>
        </section>

        <section id="inventory" className="scroll-mt-24 py-16 lg:py-24">
          <div className="mx-auto max-w-[1440px] px-4 sm:px-6">
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#a24b2d]">What an agency can list</p>
            <h2 className="mt-3 max-w-2xl font-[family-name:var(--font-display)] text-4xl tracking-tight sm:text-5xl">
              Houses, flats, plots, shops, and the rest of the catalog.
            </h2>
          </div>
          <div className="mt-10 flex gap-4 overflow-x-auto px-4 pb-3 sm:px-6 [scrollbar-width:thin]">
            {inventory.map((item, index) => (
              <FilmReveal key={item.label} index={index} className="shrink-0">
                <figure className="group relative h-[420px] w-[240px] overflow-hidden sm:w-[280px]">
                  <Image src={item.src} alt={item.alt} fill className="object-cover transition duration-700 group-hover:scale-[1.04]" sizes="280px" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#1a1714]/90 via-[#1a1714]/20 to-transparent" />
                  <figcaption className="absolute inset-x-0 bottom-0 p-4">
                    <p className="font-[family-name:var(--font-display)] text-2xl text-[#f3eee6]">{item.label}</p>
                    <p className="mt-1 text-sm text-[#f3eee6]/85">{item.note}</p>
                  </figcaption>
                </figure>
              </FilmReveal>
            ))}
          </div>
        </section>

        <section id="features" className="scroll-mt-24 bg-[#1a1714] py-16 text-[#f3eee6] lg:py-24">
          <div className="mx-auto grid max-w-[1440px] gap-10 px-4 sm:px-6 lg:grid-cols-[0.95fr_1.05fr]">
            <div className="lg:sticky lg:top-28 lg:self-start">
              <div className="relative h-72 overflow-hidden sm:h-[460px]">
                <Image src={feature.photo} alt={feature.alt} fill className="object-cover" sizes="(max-width: 1024px) 100vw, 46vw" />
                <p className="absolute bottom-0 left-0 bg-[#1a1714]/84 px-4 py-2 text-xs uppercase tracking-[0.16em]">
                  {feature.caption}
                </p>
              </div>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-[0.22em] text-[#e2b089]">The product</p>
              <h2 className="mt-3 font-[family-name:var(--font-display)] text-4xl tracking-tight sm:text-5xl">
                Written for a Pakistani listing desk.
              </h2>
              <div className="mt-10 divide-y divide-white/10">
                {features.map((item, index) => (
                  <StickyFeatureReveal key={item.title}>
                    <button
                      type="button"
                      className="flex w-full scroll-mt-28 flex-col items-start py-6 text-left"
                      onMouseEnter={() => setActiveFeature(index)}
                      onFocus={() => setActiveFeature(index)}
                      onClick={() => setActiveFeature(index)}
                    >
                      <span className="text-sm text-[#e2b089]">0{index + 1}</span>
                      <span className="mt-2 font-[family-name:var(--font-display)] text-2xl sm:text-3xl">{item.title}</span>
                      <span className="mt-3 max-w-lg text-sm leading-7 text-[#f3eee6]/75">{item.copy}</span>
                    </button>
                  </StickyFeatureReveal>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="relative isolate min-h-[520px] overflow-hidden">
          <Image src={photos.kitchenOpen} alt="Open kitchen with a white island and four stools" fill className="object-cover" sizes="100vw" />
          <div className="absolute inset-0 bg-[#1a1714]/55" />
          <MeasureReveal className="relative mx-auto flex min-h-[520px] max-w-[1440px] flex-col justify-end px-4 py-14 sm:px-6">
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#e2b089]">How a listing is stored</p>
            <h2 className="mt-3 max-w-2xl font-[family-name:var(--font-display)] text-4xl tracking-tight text-[#f3eee6] sm:text-5xl">
              PKR as a whole number. Area as a value and a unit.
            </h2>
            <p className="mt-4 max-w-xl text-sm leading-7 text-[#f3eee6]/85">
              A 10 marla house is saved as 10 marla and as 2,250 square feet when the default of 225 is in force. Search uses the square-foot figure.
            </p>
            <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                ["Marla", "Default 225 sq ft, from configuration"],
                ["Kanal", "One kanal is 20 marla"],
                ["Sq ft", "The normalized search area"],
                ["Sq yd", "One square yard is 9 sq ft"],
              ].map(([unit, detail]) => (
                <div key={unit} className="bg-[#f3eee6]/95 px-4 py-4 text-[#1a1714]">
                  <p className="font-[family-name:var(--font-display)] text-2xl">{unit}</p>
                  <p className="mt-1 text-sm text-[#5a534b]">{detail}</p>
                </div>
              ))}
            </div>
          </MeasureReveal>
        </section>

        <section className="bg-[#24352f] py-12">
          <div className="mx-auto max-w-[1440px] px-4 sm:px-6">
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#e2b089]">Rooms, streets, night exteriors</p>
          </div>
          <div className="mt-6 flex gap-3 overflow-x-auto px-4 pb-2 sm:px-6 [scrollbar-width:thin]">
            {gallery.map(([src, alt, caption]) => (
              <GalleryReveal key={caption} className="shrink-0">
                <figure className="group relative h-64 w-[78vw] overflow-hidden sm:h-80 sm:w-[440px]">
                  <Image src={src} alt={alt} fill className="object-cover transition duration-700 group-hover:scale-[1.05]" sizes="440px" />
                  <figcaption className="absolute inset-x-0 bottom-0 bg-[#1a1714]/82 px-4 py-2 text-sm text-[#f3eee6]">
                    {caption}
                  </figcaption>
                </figure>
              </GalleryReveal>
            ))}
          </div>
        </section>

        <section id="how" className="mx-auto max-w-[1440px] scroll-mt-24 px-4 py-16 sm:px-6 lg:py-24">
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#a24b2d]">How it works</p>
          <h2 className="mt-3 max-w-2xl font-[family-name:var(--font-display)] text-4xl tracking-tight sm:text-5xl">
            Three steps from a new agency to a live listing.
          </h2>
          <ol className="relative mt-12 space-y-12 border-l border-[#1a1714]/15 pl-6 sm:pl-10">
            {steps.map((step, index) => (
              <StepReveal key={step.number} index={index}>
                <li className="grid gap-6 lg:grid-cols-[1fr_0.9fr] lg:items-center">
                  <div>
                    <p className="font-[family-name:var(--font-display)] text-5xl text-[#a24b2d]">{step.number}</p>
                    <h3 className="mt-3 text-2xl font-medium">{step.title}</h3>
                    <p className="mt-3 max-w-lg text-sm leading-7 text-[#5a534b]">{step.copy}</p>
                  </div>
                  <figure className={`relative h-52 overflow-hidden sm:h-64 ${index === 1 ? "lg:order-first" : ""}`}>
                    <Image src={step.photo} alt={step.alt} fill className="object-cover" sizes="(max-width: 1024px) 100vw, 40vw" />
                  </figure>
                </li>
              </StepReveal>
            ))}
          </ol>
        </section>

        <section id="pricing" className="scroll-mt-24 bg-[#ebe3d6] py-16 lg:py-24">
          <div className="mx-auto grid max-w-[1440px] items-stretch gap-0 px-4 sm:px-6 lg:grid-cols-2">
            <div className="relative min-h-[320px]">
              <Image src={photos.nightExterior} alt="House and pool photographed at night" fill className="object-cover" sizes="(max-width: 1024px) 100vw, 50vw" />
              <p className="absolute bottom-4 left-14 bg-[#1a1714]/80 px-3 py-2 text-sm text-[#f3eee6] sm:left-4">
                Night exterior. Billing stays manual on this plan.
              </p>
            </div>
            <PricingReveal className="bg-[#f3eee6] px-6 py-10 sm:px-10">
              <p className="text-[11px] uppercase tracking-[0.22em] text-[#a24b2d]">Current plan</p>
              <h2 className="mt-3 font-[family-name:var(--font-display)] text-4xl tracking-tight">Starter is the plan on the books today.</h2>
              <p className="mt-4 max-w-md text-sm leading-7 text-[#5a534b]">
                The super admin activates a subscription after payment. More plans can be added from the admin panel without changing the agency websites.
              </p>
              <PlanLift className="mt-8 border border-[#1a1714]/10 bg-white">
                <div className="flex items-end justify-between gap-4 border-b border-[#1a1714]/10 px-5 py-5">
                  <div>
                    <p className="text-sm text-[#7a4a32]">Starter</p>
                    <p className="mt-1 font-[family-name:var(--font-display)] text-4xl">PKR 5,000</p>
                  </div>
                  <p className="text-sm text-[#5a534b]">per month</p>
                </div>
                <dl className="divide-y divide-[#1a1714]/10 text-sm">
                  {[
                    ["Yearly", "PKR 50,000"],
                    ["Listings", "20 published, sold, or rented"],
                    ["Agents", "3"],
                    ["Images", "10 per listing when media is enabled"],
                    ["Custom domain", "Not included"],
                    ["Activation", "Manual, from admin"],
                  ].map(([label, value]) => (
                    <div key={label} className="flex items-start justify-between gap-4 px-5 py-3">
                      <dt className="text-[#5a534b]">{label}</dt>
                      <dd className="text-right font-medium">{value}</dd>
                    </div>
                  ))}
                </dl>
                <div className="px-5 py-5">
                  <Link href="/admin/login" className="inline-flex bg-[#24352f] px-5 py-3 text-sm font-medium text-[#f3eee6]">
                    Activate from admin
                  </Link>
                </div>
              </PlanLift>
            </PricingReveal>
          </div>
        </section>

        <section className="mx-auto max-w-[1440px] px-4 py-16 sm:px-6 lg:py-24">
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#a24b2d]">Jobs, not testimonials</p>
          <h2 className="mt-3 max-w-2xl font-[family-name:var(--font-display)] text-4xl tracking-tight">
            Three roles. Three different needs. No buyer login.
          </h2>
          <RoleReveal className="mt-10 grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
            <figure>
              <div className="relative h-72 overflow-hidden sm:h-[420px]">
                <Image src={photos.modernHouse} alt="Modern white house with a pool" fill className="object-cover" sizes="(max-width: 1024px) 100vw, 55vw" />
              </div>
              <blockquote className="border border-t-0 border-[#1a1714]/10 bg-white p-6">
                <p className="font-[family-name:var(--font-display)] text-3xl leading-snug">
                  “I need every listing in one panel, and a site I can send on WhatsApp the same day.”
                </p>
                <footer className="mt-4 text-sm text-[#a24b2d]">Agency owner · a job this product is written for</footer>
              </blockquote>
            </figure>
            <div className="flex flex-col gap-6">
              <figure className="grid grid-cols-[120px_1fr] gap-4 sm:grid-cols-[160px_1fr]">
                <div className="relative min-h-[140px] overflow-hidden">
                  <Image src={photos.apartmentBright} alt="Bright apartment interior with plants" fill className="object-cover" sizes="160px" />
                </div>
                <blockquote className="flex flex-col justify-center">
                  <p className="font-[family-name:var(--font-display)] text-2xl leading-snug">
                    “I should only see the homes assigned to me, and I should not publish past the plan cap.”
                  </p>
                  <footer className="mt-3 text-sm text-[#a24b2d]">Agent · a job this product is written for</footer>
                </blockquote>
              </figure>
              <figure className="grid grid-cols-[120px_1fr] gap-4 sm:grid-cols-[160px_1fr]">
                <div className="relative min-h-[140px] overflow-hidden">
                  <Image src={photos.porchHouse} alt="House entrance at dusk" fill className="object-cover" sizes="160px" />
                </div>
                <blockquote className="flex flex-col justify-center">
                  <p className="font-[family-name:var(--font-display)] text-2xl leading-snug">
                    “I want the price, the area in marla, and a way to call. I do not want another account.”
                  </p>
                  <footer className="mt-3 text-sm text-[#a24b2d]">Buyer · a job this product is written for</footer>
                </blockquote>
              </figure>
            </div>
          </RoleReveal>
        </section>

        <section id="faq" className="scroll-mt-24 bg-[#ebe3d6] py-16 lg:py-20">
          <div className="mx-auto grid max-w-[1440px] gap-10 px-4 sm:px-6 lg:grid-cols-[0.7fr_1.3fr]">
            <FaqReveal>
              <p className="text-[11px] uppercase tracking-[0.22em] text-[#a24b2d]">FAQ</p>
              <h2 className="mt-3 font-[family-name:var(--font-display)] text-4xl tracking-tight">Questions agencies ask first.</h2>
              <div className="relative mt-8 hidden h-64 overflow-hidden lg:block">
                <Image src={photos.suburban} alt="House with a wraparound porch and a lawn" fill className="object-cover" sizes="32vw" />
                <p className="absolute inset-x-0 bottom-0 bg-[#1a1714]/82 px-4 py-2 text-sm text-[#f3eee6]">
                  A house listing still needs a city and an area from the catalog.
                </p>
              </div>
            </FaqReveal>
            <div className="divide-y divide-[#1a1714]/15 border-y border-[#1a1714]/15">
              {faqs.map(([question, answer], index) => {
                const open = openFaq === index;
                return (
                  <div key={question}>
                    <button
                      type="button"
                      className="flex w-full items-baseline gap-4 py-5 text-left"
                      onClick={() => setOpenFaq(open ? -1 : index)}
                      aria-expanded={open}
                    >
                      <span className="w-8 shrink-0 font-[family-name:var(--font-display)] text-[#a24b2d]">0{index + 1}</span>
                      <span className="flex-1 font-medium">{question}</span>
                      <span className="text-[#a24b2d]">{open ? "–" : "+"}</span>
                    </button>
                    <motion.div
                      initial={false}
                      animate={{ height: open ? "auto" : 0, opacity: open ? 1 : 0 }}
                      transition={{ duration: reduceMotion ? 0 : 0.4, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <p className="pb-5 pl-12 text-sm leading-7 text-[#5a534b]">{answer}</p>
                    </motion.div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section ref={ctaRef} className="grid lg:grid-cols-2">
          <CtaReveal className="flex flex-col justify-center bg-[#1a1714] px-5 py-16 text-[#f3eee6] sm:px-10 lg:px-14">
            <h2 className="max-w-xl font-[family-name:var(--font-display)] text-4xl tracking-tight sm:text-5xl">
              Put the catalog, the plan, and the agency login in place.
            </h2>
            <p className="mt-4 max-w-md text-sm leading-7 text-[#f3eee6]/80">
              Super admin manages agencies and plans. The agency team manages listings. The public site is what the buyer sees.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/admin/login" className="bg-[#f3eee6] px-5 py-3 text-sm font-medium text-[#1a1714]">
                Super admin
              </Link>
              <Link href="/panel/login" className="border border-[#f3eee6]/35 px-5 py-3 text-sm font-medium">
                Agency panel
              </Link>
            </div>
          </CtaReveal>
          <div className="relative min-h-[320px] overflow-hidden lg:min-h-[460px]">
            <motion.div className="absolute inset-[-8%]" style={{ y: ctaY }}>
              <Image src={photos.street} alt="Residential street with a wooden house and trees" fill className="object-cover" sizes="(max-width: 1024px) 100vw, 50vw" />
            </motion.div>
            <p className="absolute bottom-4 right-4 left-14 bg-[#1a1714]/80 px-3 py-2 text-sm text-[#f3eee6] sm:left-4 sm:right-auto">
              Residential street. This is the kind of page a buyer opens from WhatsApp.
            </p>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#1a1714]/10 px-4 py-12 sm:px-6">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="font-[family-name:var(--font-display)] text-2xl">Real Estate SaaS</p>
            <p className="mt-2 max-w-md text-sm leading-6 text-[#5a534b]">
              Agency websites, listing panels, and subscriptions for teams selling and renting property in Pakistan.
            </p>
          </div>
          <div className="flex flex-wrap gap-5 text-sm text-[#5a534b]">
            <a href="#inventory">Inventory</a>
            <a href="#features">The product</a>
            <a href="#pricing">Pricing</a>
            <Link href="/panel/login">Agency login</Link>
            <Link href="/admin/login">Admin login</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
