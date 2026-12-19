import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CmsArticle } from "@/components/site/cms-public";
import { cmsHost, getCmsPage, isTenantCmsHost } from "@/lib/cms";
import { cmsMetadata } from "@/lib/seo/metadata";

const RESERVED_SLUGS = ["buy", "rent", "properties", "property", "panel", "admin", "contact", "sitemap.xml", "robots.txt"];

type PageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const result = await getCmsPage(slug);

  return cmsMetadata(slug, result.page?.meta_title ?? result.page?.title, result.page?.meta_description);
}

export default async function CmsPublicPage({ params }: PageProps) {
  const { slug } = await params;
  const host = await cmsHost();

  if (!isTenantCmsHost(host) || RESERVED_SLUGS.includes(slug)) {
    notFound();
  }

  const result = await getCmsPage(slug);
  if (!result.page && result.status === 404 && result.message !== "Coming soon") {
    notFound();
  }

  return <CmsArticle slug={slug} />;
}
