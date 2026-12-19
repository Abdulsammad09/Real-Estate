import { SeoLandingPage, seoLandingMetadata } from "@/components/seo/seo-landing-page";

type PageProps = {
  params: Promise<{ type: string; area: string }>;
};

export async function generateMetadata({ params }: PageProps) {
  const { type, area } = await params;
  return seoLandingMetadata("buy", type, area);
}

export default async function BuyTypeAreaPage({ params }: PageProps) {
  const { type, area } = await params;
  return <SeoLandingPage purpose="buy" typeSlug={type} areaSlug={area} />;
}
