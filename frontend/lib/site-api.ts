import { headers } from "next/headers";
import { laravelUrl } from "@/lib/session";

export type SiteSettings = {
  name: string;
  subdomain: string;
  custom_domain: string | null;
  status: string;
  logo_url: string | null;
  primary_color: string | null;
  secondary_color: string | null;
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  address: string | null;
  about_text: string | null;
  facebook: string | null;
  instagram: string | null;
  heading_font: string;
  body_font: string;
  heading_font_family: string;
  body_font_family: string;
  heading_font_google: string | null;
  body_font_google: string | null;
  enabled_property_type_ids: number[];
  watermark_enabled: boolean;
  show_powered_by: boolean;
  menu_pages: unknown[];
  google_analytics_id?: string | null;
  google_site_verification?: string | null;
};

export type SiteListing = {
  id: number;
  reference_code: string;
  title: string;
  slug: string;
  purpose: string;
  property_type: { id: number; name: string; slug: string; category: string } | null;
  city: { id: number; name: string; slug: string } | null;
  area: { id: number; name: string; slug: string } | null;
  price: number;
  price_negotiable: boolean;
  area_value: number | string | null;
  area_unit: string | null;
  area_sqft: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  floor_number: number | null;
  plot_length: number | null;
  plot_width: number | null;
  is_corner_plot: boolean | null;
  has_boundary_wall: boolean | null;
  furnished: string | null;
  status: string;
  is_featured: boolean;
  published_at: string | null;
  cover_image: {
    url?: string | null;
    medium_url?: string | null;
    thumb_url?: string | null;
  } | null;
  images?: {
    id: number;
    url?: string | null;
    medium_url?: string | null;
    thumb_url?: string | null;
  }[];
};

export type SiteHomeData = {
  settings: SiteSettings;
  featured: SiteListing[];
  latest: SiteListing[];
  plots: SiteListing[];
  counts_by_type: { id: number; name: string | null; slug: string | null; count: number }[];
  counts_by_area: { id: number; name: string | null; slug: string | null; city_slug?: string | null; city_name?: string | null; count: number }[];
};

export type SitePayload<T> =
  | { kind: "ok"; robots: string; data: T }
  | { kind: "coming_soon"; robots: string; data: Partial<SiteSettings> & { name?: string } }
  | { kind: "not_found" }
  | { kind: "unavailable" };

export const DEFAULT_PRIMARY = "#0F6E6B";
export const DEFAULT_SECONDARY = "#0E2A47";

export async function getRequestHost(): Promise<string> {
  const store = await headers();
  return store.get("x-tenant-host") ?? store.get("x-forwarded-host") ?? store.get("host") ?? "";
}

export async function getSiteSettings(): Promise<SitePayload<SiteSettings>> {
  return readSitePayload<SiteSettings>("/api/v1/site/settings");
}

export async function getSiteHome(): Promise<SitePayload<SiteHomeData>> {
  return readSitePayload<SiteHomeData>("/api/v1/site/home");
}

async function readSitePayload<T>(path: string): Promise<SitePayload<T>> {
  const host = await getRequestHost();

  try {
    const response = await fetch(laravelUrl(path), {
      headers: {
        Accept: "application/json",
        "X-Tenant-Host": host,
      },
      next: { revalidate: 60, tags: [`site:${host}`, "site"] },
    });

    if (response.status === 404) {
      return { kind: "not_found" };
    }

    if (response.status === 503) {
      return { kind: "unavailable" };
    }

    if (!response.ok) {
      return { kind: "unavailable" };
    }

    const payload = (await response.json()) as {
      coming_soon?: boolean;
      robots?: string;
      data?: T;
    };

    if (payload.coming_soon) {
      return {
        kind: "coming_soon",
        robots: payload.robots ?? "noindex",
        data: (payload.data ?? {}) as Partial<SiteSettings> & { name?: string },
      };
    }

    return {
      kind: "ok",
      robots: payload.robots ?? "index",
      data: payload.data as T,
    };
  } catch {
    return { kind: "unavailable" };
  }
}

export function siteColors(settings: { primary_color?: string | null; secondary_color?: string | null }) {
  return {
    primary: settings.primary_color || DEFAULT_PRIMARY,
    secondary: settings.secondary_color || DEFAULT_SECONDARY,
  };
}
