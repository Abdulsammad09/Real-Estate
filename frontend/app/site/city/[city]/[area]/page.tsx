import { LocationLandingPage, locationMetadata } from "@/components/seo/location-landing-page";

type PageProps = {
  params: Promise<{ city: string; area: string }>;
};

export async function generateMetadata({ params }: PageProps) {
  const { city, area } = await params;
  return locationMetadata(city, area);
}

export default async function SiteCityAreaPage({ params }: PageProps) {
  const { city, area } = await params;
  return <LocationLandingPage citySlug={city} areaSlug={area} />;
}
