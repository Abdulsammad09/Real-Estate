import type { Metadata } from "next";
import { CitiesIndexPage } from "@/components/seo/location-landing-page";
import { tenantMetadata } from "@/lib/seo/metadata";

export function generateMetadata(): Promise<Metadata> {
  return tenantMetadata({
    title: "Cities and areas",
    description: "Browse published listings by city and area.",
    path: "/cities",
  });
}

export default function SiteCitiesPage() {
  return <CitiesIndexPage />;
}
