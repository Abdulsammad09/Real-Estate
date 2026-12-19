import { SeoLandingPage, seoLandingMetadata } from "@/components/seo/seo-landing-page";

type PageProps = {
  params: Promise<{ type: string; area: string }>;
};

export async function generateMetadata({ params }: PageProps) {
  const { type, area } = await params;
  return seoLandingMetadata("rent", type, area);
}

export default async function RentTypeAreaPage({ params }: PageProps) {
  const { type, area } = await params;
  return <SeoLandingPage purpose="rent" typeSlug={type} areaSlug={area} />;
}
