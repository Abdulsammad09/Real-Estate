import type { Metadata } from "next";
import { ContactPageBody } from "@/components/site/cms-public";
import { tenantMetadata } from "@/lib/seo/metadata";

export function generateMetadata(): Promise<Metadata> {
  return tenantMetadata({
    title: "Contact",
    description: "Contact this agency.",
    path: "/contact",
  });
}

export default function SiteContactPage() {
  return <ContactPageBody />;
}
