import { propertyPath, seoLandingPath, seoPurposeFromListing } from "@/lib/seo/routes";
import type { PublicPropertySeo, SeoSettings } from "@/lib/seo/types";

type JsonLd = Record<string, unknown>;

export function organizationJsonLd(settings: SeoSettings, baseUrl: string): JsonLd {
  const sameAs = [settings.facebook, settings.instagram].filter((value): value is string => Boolean(value));

  return {
    "@context": "https://schema.org",
    "@type": "RealEstateAgent",
    name: settings.name,
    url: `${baseUrl.replace(/\/$/, "")}/`,
    ...(settings.logo_url ? { logo: settings.logo_url, image: settings.logo_url } : {}),
    ...(settings.phone ? { telephone: settings.phone } : {}),
    ...(settings.email ? { email: settings.email } : {}),
    ...(settings.address ? { address: settings.address } : {}),
    ...(settings.about_text ? { description: settings.about_text } : {}),
    ...(sameAs.length > 0 ? { sameAs } : {}),
  };
}

export function listingJsonLd(
  property: Omit<PublicPropertySeo, "price"> & { price: number | null; published_at?: string | null },
  baseUrl: string,
): JsonLd {
  const url = `${baseUrl.replace(/\/$/, "")}${propertyPath(property.slug)}`;
  const images = [
    property.cover_image?.url,
    ...(property.images ?? []).map((image) => image.url),
  ].filter((value): value is string => Boolean(value));
  const availability =
    property.status === "published"
      ? "https://schema.org/InStock"
      : "https://schema.org/SoldOut";

  return {
    "@context": "https://schema.org",
    "@type": "RealEstateListing",
    name: property.title,
    url,
    ...(property.description ? { description: property.description } : {}),
    ...(property.published_at ? { datePosted: property.published_at } : {}),
    ...(images.length > 0 ? { image: images } : {}),
    ...(property.address || property.area || property.city
      ? {
          address: {
            "@type": "PostalAddress",
            streetAddress: property.address ?? undefined,
            addressLocality: property.area?.name ?? property.city?.name,
            addressRegion: property.city?.name,
            addressCountry: "PK",
          },
        }
      : {}),
    offers: {
      "@type": "Offer",
      ...(property.price != null ? { price: property.price } : {}),
      priceCurrency: "PKR",
      availability,
      url,
    },
  };
}

export function breadcrumbJsonLd(
  items: Array<{ name: string; path: string }>,
  baseUrl: string,
): JsonLd {
  const origin = baseUrl.replace(/\/$/, "");

  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: `${origin}${item.path === "/" ? "/" : item.path}`,
    })),
  };
}

export function listingBreadcrumbs(property: PublicPropertySeo): Array<{ name: string; path: string }> {
  const purpose = seoPurposeFromListing(property.purpose);
  const crumbs = [
    { name: "Home", path: "/" },
    { name: purpose === "rent" ? "Rent" : "Buy", path: seoLandingPath(purpose) },
  ];

  if (property.property_type?.slug) {
    crumbs.push({
      name: property.property_type.name,
      path: seoLandingPath(purpose, property.property_type.slug),
    });
  }

  if (property.property_type?.slug && property.area?.slug) {
    crumbs.push({
      name: property.area.name,
      path: seoLandingPath(purpose, property.property_type.slug, property.area.slug),
    });
  }

  crumbs.push({ name: property.title, path: propertyPath(property.slug) });

  return crumbs;
}

export function searchBreadcrumbs(
  purpose: "buy" | "rent" | null,
  typeName?: string | null,
  typeSlug?: string | null,
  areaName?: string | null,
  areaSlug?: string | null,
): Array<{ name: string; path: string }> {
  const crumbs = [{ name: "Home", path: "/" }];

  if (!purpose) {
    crumbs.push({ name: "Properties", path: "/properties" });
    return crumbs;
  }

  crumbs.push({ name: purpose === "rent" ? "Rent" : "Buy", path: seoLandingPath(purpose) });

  if (typeSlug && typeName) {
    crumbs.push({ name: typeName, path: seoLandingPath(purpose, typeSlug) });
  }

  if (typeSlug && areaSlug && areaName) {
    crumbs.push({ name: areaName, path: seoLandingPath(purpose, typeSlug, areaSlug) });
  }

  return crumbs;
}
