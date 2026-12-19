import { SeoLandingPage, seoLandingMetadata } from "@/components/seo/seo-landing-page";

export function generateMetadata() {
  return seoLandingMetadata("rent");
}

export default function RentPage() {
  return <SeoLandingPage purpose="rent" />;
}
