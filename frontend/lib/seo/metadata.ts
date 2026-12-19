import type { Metadata } from "next";
import { headers } from "next/headers";
import { fetchPublicProperty, fetchTenantSeo } from "@/lib/seo/fetch";
import { requestHost } from "@/lib/seo/host";
import { publicSiteBaseUrl } from "@/lib/site-path-server";
import { propertyPath, seoLandingPath, type SeoPurpose } from "@/lib/seo/routes";
import type { SeoPayload } from "@/lib/seo/types";

export type TenantMetadataInput = {
  title?: string;
  description?: string;
  path?: string;
  image?: string | null;
  noindex?: boolean;
  type?: "website" | "article";
};

function descriptionFrom(payload: SeoPayload, fallback?: string): string {
  return (
    fallback ||
    payload.data.settings.about_text ||
    `${payload.data.settings.name} property listings for sale and rent.`
  );
}

export function metadataFromSeo(payload: SeoPayload, input: TenantMetadataInput = {}): Metadata {
  const settings = payload.data.settings;
  const title = input.title ? `${input.title} | ${settings.name}` : settings.name;
  const description = descriptionFrom(payload, input.description);
  const canonical = `${payload.canonical_base_url.replace(/\/$/, "")}${input.path && input.path !== "/" ? input.path : "/"}`;
  const noindex = input.noindex || payload.robots === "noindex" || payload.coming_soon;
  const image = input.image || settings.share_image_url || settings.logo_url;

  return {
    title,
    description,
    metadataBase: new URL(payload.canonical_base_url),
    alternates: {
      canonical,
    },
    robots: noindex ? { index: false, follow: false } : { index: true, follow: true },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: settings.name,
      type: input.type ?? "website",
      locale: "en_PK",
      ...(image ? { images: [{ url: image, alt: title }] } : {}),
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title,
      description,
      ...(image ? { images: [image] } : {}),
    },
    ...(settings.google_site_verification
      ? { verification: { google: settings.google_site_verification } }
      : {}),
  };
}

async function withPublicBase(payload: SeoPayload): Promise<SeoPayload> {
  const canonical = await publicSiteBaseUrl(payload.canonical_base_url);
  return { ...payload, canonical_base_url: canonical };
}

export async function tenantMetadata(input: TenantMetadataInput = {}): Promise<Metadata> {
  const host = requestHost(await headers());
  const result = await fetchTenantSeo(host);

  if (result.status !== "ok") {
    return {
      title: "Website not found",
      robots: { index: false, follow: false },
    };
  }

  return metadataFromSeo(await withPublicBase(result.payload), input);
}

export async function homeMetadata(): Promise<Metadata> {
  return tenantMetadata({ path: "/" });
}

export async function searchMetadata(input: {
  purpose?: SeoPurpose | null;
  typeName?: string | null;
  typeSlug?: string | null;
  areaName?: string | null;
  areaSlug?: string | null;
} = {}): Promise<Metadata> {
  const purpose = input.purpose ?? null;
  const path = purpose
    ? seoLandingPath(purpose, input.typeSlug, input.areaSlug)
    : "/properties";

  const bits = [
    purpose === "rent" ? "Rent" : purpose === "buy" ? "Buy" : "Properties",
    input.typeName,
    input.areaName ? `in ${input.areaName}` : null,
  ].filter(Boolean);

  return tenantMetadata({
    title: bits.join(" "),
    path,
  });
}

export async function cmsMetadata(slug: string, title?: string | null, description?: string | null): Promise<Metadata> {
  return tenantMetadata({
    title: title ?? slug,
    description: description ?? undefined,
    path: `/${slug}`,
  });
}

export async function propertyMetadata(slug: string): Promise<Metadata> {
  const host = requestHost(await headers());
  const [seo, property] = await Promise.all([fetchTenantSeo(host), fetchPublicProperty(host, slug)]);

  if (seo.status !== "ok") {
    return {
      title: "Website not found",
      robots: { index: false, follow: false },
    };
  }

  if (!property) {
    return metadataFromSeo(await withPublicBase(seo.payload), {
      title: "Property not found",
      path: propertyPath(slug),
      noindex: true,
    });
  }

  const image = property.cover_image?.url ?? property.images?.[0]?.url ?? null;
  const location = [property.area?.name, property.city?.name].filter(Boolean).join(", ");
  const description = property.description || [property.title, location].filter(Boolean).join(" in ");

  return metadataFromSeo(await withPublicBase(seo.payload), {
    title: property.title,
    description,
    path: propertyPath(property.slug),
    image,
    type: "article",
  });
}
