import { SeoLandingPage, seoLandingMetadata } from "@/components/seo/seo-landing-page";

type PageProps = {
  params: Promise<{ type: string }>;
};

export async function generateMetadata({ params }: PageProps) {
  const { type } = await params;
  return seoLandingMetadata("rent", type);
}

export default async function RentTypePage({ params }: PageProps) {
  const { type } = await params;
  return <SeoLandingPage purpose="rent" typeSlug={type} />;
}
