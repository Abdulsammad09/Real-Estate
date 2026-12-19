import type { CSSProperties, ReactNode } from "react";
import type { Metadata } from "next";
import Script from "next/script";
import { Suspense } from "react";
import { connection } from "next/server";
import { Plus_Jakarta_Sans } from "next/font/google";
import { DarFooter } from "@/components/site/dar/dar-footer";
import { DarHeader } from "@/components/site/dar/dar-header";
import { DarSiteProvider } from "@/components/site/dar/dar-site";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { SiteLocaleProvider } from "@/components/site/site-locale";
import { SitePathProvider } from "@/components/site/site-path";
import { getSiteBase } from "@/lib/site-path-server";
import { StatusScreen } from "@/components/site/status-screen";
import { tenantMetadata } from "@/lib/seo/metadata";
import { getSiteLocale } from "@/lib/site-locale-server";
import { getSiteSettings, siteColors, type SiteSettings } from "@/lib/site-api";
import "./alpha-site.css";
import "./dar-site.css";

const darSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-dar",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  return tenantMetadata();
}

async function DynamicMarker() {
  await connection();
  return null;
}

async function SiteChrome({ children }: { children: ReactNode }) {
  const payload = await getSiteSettings();

  if (payload.kind === "not_found") {
    return <StatusScreen title="Website not found" message="No agency website is published on this address." />;
  }

  if (payload.kind === "unavailable") {
    return (
      <StatusScreen
        title="This website is currently unavailable"
        message="This agency website is not available right now. Please try again later."
      />
    );
  }

  if (payload.kind === "coming_soon") {
    const colors = siteColors(payload.data);
    return (
      <div
        className="flex min-h-full flex-1 flex-col"
        style={
          {
            "--site-primary": colors.primary,
            "--site-secondary": colors.secondary,
          } as CSSProperties
        }
      >
        <StatusScreen
          eyebrow={payload.data.name}
          title="Coming soon"
          message="This agency website is being prepared. Please check back later."
        />
      </div>
    );
  }

  const colors = siteColors(payload.data);
  const fonts = siteFonts(payload.data);
  const alpha = payload.data.subdomain === "alpha";
  const dar = payload.data.subdomain === "dar-estates";
  const locale = await getSiteLocale();
  const siteBase = await getSiteBase();
  const analyticsId = analyticsMeasurementId(payload.data.google_analytics_id);

  if (dar) {
    return (
      <div lang="en" className={`${darSans.variable} flex min-h-full flex-1 flex-col`}>
        {analyticsId ? (
          <>
            <Script src={`https://www.googletagmanager.com/gtag/js?id=${analyticsId}`} strategy="afterInteractive" />
            <Script id="google-analytics" strategy="afterInteractive">
              {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${analyticsId}');`}
            </Script>
          </>
        ) : null}
        <SitePathProvider base={siteBase}>
          <SiteLocaleProvider initialLocale={locale}>
            <DarSiteProvider>
              <DarHeader />
              <div className="flex-1">{children}</div>
              <DarFooter settings={payload.data} />
            </DarSiteProvider>
          </SiteLocaleProvider>
        </SitePathProvider>
      </div>
    );
  }

  return (
    <div
      lang={locale === "ur" ? "ur" : "en"}
      dir={locale === "ur" ? "rtl" : "ltr"}
      className={`site-theme flex min-h-full flex-1 flex-col text-slate-900 ${alpha ? "alpha-site bg-[#f6f1e8]" : "bg-slate-50"}`}
      style={
        {
          "--site-primary": colors.primary,
          "--site-secondary": colors.secondary,
          "--site-heading": fonts.heading,
          "--site-body": fonts.body,
          fontFamily: fonts.body,
        } as CSSProperties
      }
    >
      {fonts.href ? <link rel="stylesheet" href={fonts.href} /> : null}
      {analyticsId ? (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${analyticsId}`} strategy="afterInteractive" />
          <Script id="google-analytics" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${analyticsId}');`}
          </Script>
        </>
      ) : null}
      <style>{`.site-theme h1,.site-theme h2,.site-theme h3{font-family:var(--site-heading),sans-serif;letter-spacing:-0.02em}`}</style>
      <SitePathProvider base={siteBase}>
        <SiteLocaleProvider initialLocale={locale}>
          <SiteHeader settings={payload.data} />
          <div className="flex-1">{children}</div>
          <SiteFooter settings={payload.data} />
        </SiteLocaleProvider>
      </SitePathProvider>
    </div>
  );
}

function analyticsMeasurementId(value: string | null | undefined): string | null {
  if (!value) {
    return null;
  }
  const id = value.trim().toUpperCase();
  return /^G-[A-Z0-9]+$/.test(id) ? id : null;
}

function siteFonts(settings: SiteSettings) {
  const heading = settings.heading_font_family || "Fraunces";
  const body = settings.body_font_family || "Outfit";
  const families = [settings.heading_font_google, settings.body_font_google].filter(Boolean);
  const href = families.length
    ? `https://fonts.googleapis.com/css2?${families.map((family) => `family=${family}`).join("&")}&display=swap`
    : "https://fonts.googleapis.com/css2?family=Fraunces:wght@500;600;700&family=Outfit:wght@400;500;600;700&display=swap";

  return {
    heading: `"${heading}", sans-serif`,
    body: `"${body}", sans-serif`,
    href,
  };
}

export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <Suspense fallback={null}>
        <DynamicMarker />
      </Suspense>
      <Suspense
        fallback={
          <div className="flex min-h-full flex-1 items-center justify-center bg-slate-50 text-slate-600">
            Loading agency website…
          </div>
        }
      >
        <SiteChrome>{children}</SiteChrome>
      </Suspense>
    </>
  );
}
