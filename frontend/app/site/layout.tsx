import type { CSSProperties, ReactNode } from "react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { StatusScreen } from "@/components/site/status-screen";
import { getSiteSettings, siteColors } from "@/lib/site-api";

export async function generateMetadata(): Promise<Metadata> {
  const payload = await getSiteSettings();

  if (payload.kind === "coming_soon") {
    return {
      title: `${payload.data.name ?? "Agency"} — Coming soon`,
      robots: { index: false, follow: false },
    };
  }

  if (payload.kind === "ok") {
    return {
      title: payload.data.name,
      description: payload.data.about_text ?? `${payload.data.name} property listings`,
    };
  }

  if (payload.kind === "unavailable") {
    return {
      title: "This website is currently unavailable",
      robots: { index: false, follow: false },
    };
  }

  return {
    title: "Website not found",
    robots: { index: false, follow: false },
  };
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

  return (
    <div
      className="flex min-h-full flex-1 flex-col bg-slate-50 text-slate-900"
      style={
        {
          "--site-primary": colors.primary,
          "--site-secondary": colors.secondary,
        } as CSSProperties
      }
    >
      <SiteHeader settings={payload.data} />
      <div className="flex-1">{children}</div>
      <SiteFooter settings={payload.data} />
    </div>
  );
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
