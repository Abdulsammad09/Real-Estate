import { LocationLandingPage, locationMetadata } from "@/components/seo/location-landing-page";

type PageProps = {
  params: Promise<{ city: string }>;
};

export async function generateMetadata({ params }: PageProps) {
  const { city } = await params;
  return locationMetadata(city);
}

export default async function SiteCityPage({ params }: PageProps) {
  const { city } = await params;
  return <LocationLandingPage citySlug={city} />;
}
