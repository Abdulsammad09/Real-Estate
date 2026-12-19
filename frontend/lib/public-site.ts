import { laravelUrl } from "@/lib/session";
import { getRequestHost, type SiteListing } from "@/lib/site-api";

export type SiteImage = {
  id: number;
  url: string | null;
  thumb_url: string | null;
  medium_url: string | null;
  is_cover: boolean;
};

export type SiteAmenity = {
  id: number;
  name: string;
  slug: string;
  group: string | null;
};

export type PublicProperty = SiteListing & {
  price: number | null;
  cover_image: SiteImage | null;
  description: string | null;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  floors: number | null;
  floor_number: number | null;
  plot_length: number | null;
  plot_width: number | null;
  is_corner_plot: boolean | null;
  has_boundary_wall: boolean | null;
  year_built: number | null;
  possession: string | null;
  views_count: number;
  video_url: string | null;
  video_file_url: string | null;
  inquiry_enabled: boolean;
  agent: { id: number; name: string; phone: string | null } | null;
  amenities: SiteAmenity[];
  images: SiteImage[];
  down_payment: number | null;
  installment_amount: number | null;
  installment_count: number | null;
  documents: Record<string, boolean> | null;
  price_history: { price: number; recorded_at: string }[];
  reviews: { id: number; name: string; rating: number; body: string; created_at: string }[];
};

export async function getSimilarProperties(slug: string): Promise<SiteListing[]> {
  const host = await getRequestHost();

  try {
    const response = await fetch(laravelUrl(`/api/v1/site/properties/${encodeURIComponent(slug)}/similar`), {
      headers: {
        Accept: "application/json",
        "X-Tenant-Host": host,
      },
      cache: "no-store",
    });
    if (!response.ok) {
      return [];
    }
    const payload = (await response.json().catch(() => ({}))) as { data?: SiteListing[] };
    return Array.isArray(payload.data) ? payload.data : [];
  } catch {
    return [];
  }
}

export async function getPublicProperty(slug: string): Promise<{
  status: number;
  property: PublicProperty | null;
  message: string | null;
}> {
  const host = await getRequestHost();

  try {
    const response = await fetch(laravelUrl(`/api/v1/site/properties/${encodeURIComponent(slug)}`), {
      headers: {
        Accept: "application/json",
        "X-Tenant-Host": host,
      },
      cache: "no-store",
    });

    const payload = (await response.json().catch(() => ({}))) as {
      data?: PublicProperty;
      message?: string;
    };

    return {
      status: response.status,
      property: response.ok ? (payload.data ?? null) : null,
      message: payload.message ?? null,
    };
  } catch {
    return { status: 503, property: null, message: "This website is currently unavailable" };
  }
}

export function isPlot(property: PublicProperty): boolean {
  return property.property_type?.category === "plot";
}

export function contactPhone(settingsPhone: string | null | undefined, property: PublicProperty): string | null {
  return settingsPhone || property.agent?.phone || null;
}

export function contactWhatsapp(
  settingsWhatsapp: string | null | undefined,
  settingsPhone: string | null | undefined,
  property: PublicProperty,
): string | null {
  return settingsWhatsapp || contactPhone(settingsPhone, property);
}
