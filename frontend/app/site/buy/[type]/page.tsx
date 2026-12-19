import { SeoLandingPage, seoLandingMetadata } from "@/components/seo/seo-landing-page";

type PageProps = {
  params: Promise<{ type: string }>;
};

export async function generateMetadata({ params }: PageProps) {
  const { type } = await params;
  return seoLandingMetadata("buy", type);
}

export default async function BuyTypePage({ params }: PageProps) {
  const { type } = await params;
  return <SeoLandingPage purpose="buy" typeSlug={type} />;
}
