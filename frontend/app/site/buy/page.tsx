import { SeoLandingPage, seoLandingMetadata } from "@/components/seo/seo-landing-page";

export function generateMetadata() {
  return seoLandingMetadata("buy");
}

export default function BuyPage() {
  return <SeoLandingPage purpose="buy" />;
}
