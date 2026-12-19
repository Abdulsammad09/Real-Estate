export const SEO_PURPOSES = ["buy", "rent"] as const;

export type SeoPurpose = (typeof SEO_PURPOSES)[number];

export const RESERVED_SLUGS = [
  "buy",
  "rent",
  "properties",
  "property",
  "panel",
  "admin",
  "contact",
  "cities",
  "city",
  "blog",
  "sitemap.xml",
  "robots.txt",
] as const;

export function listingPurpose(seoPurpose: SeoPurpose): "sale" | "rent" {
  return seoPurpose === "buy" ? "sale" : "rent";
}

export function seoPurposeFromListing(purpose: string | null | undefined): SeoPurpose {
  return purpose === "rent" ? "rent" : "buy";
}

export function seoLandingPath(purpose: SeoPurpose, typeSlug?: string | null, areaSlug?: string | null): string {
  if (typeSlug && areaSlug) {
    return `/${purpose}/${typeSlug}/${areaSlug}`;
  }

  if (typeSlug) {
    return `/${purpose}/${typeSlug}`;
  }

  return `/${purpose}`;
}

export function propertyPath(slug: string): string {
  return `/property/${slug}`;
}

export function isSeoPurpose(value: string): value is SeoPurpose {
  return SEO_PURPOSES.includes(value as SeoPurpose);
}
