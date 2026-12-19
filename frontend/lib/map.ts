import type { PublicProperty } from "@/lib/public-site";

export type MapPoint = {
  lat: number;
  lng: number;
  source: "listing" | "address";
  label: string;
};

function asCoordinate(value: number | string | null | undefined): number | null {
  const numeric = typeof value === "number" ? value : typeof value === "string" && value.trim() !== "" ? Number(value) : NaN;
  return Number.isFinite(numeric) ? numeric : null;
}

export function listingCoordinates(property: PublicProperty): { lat: number; lng: number } | null {
  const lat = asCoordinate(property.latitude);
  const lng = asCoordinate(property.longitude);
  if (lat === null || lng === null || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return null;
  }
  return { lat, lng };
}

export function mapSearchQueries(property: PublicProperty): string[] {
  if (!property.address && !property.area?.name) {
    return [];
  }

  const city = property.city?.name;
  const area = property.area?.name;
  const address = property.address;
  const queries = [
    [address, area, city, "Pakistan"],
    [area, city, "Pakistan"],
    [address, city, "Pakistan"],
  ]
    .map((parts) => parts.filter((part): part is string => Boolean(part && part.trim())).join(", "))
    .filter((query, index, all) => query.length > 0 && all.indexOf(query) === index);

  return queries;
}

export function openStreetMapEmbed(point: { lat: number; lng: number }, pad = 0.012): string {
  const bbox = [point.lng - pad, point.lat - pad, point.lng + pad, point.lat + pad].join(",");
  const params = new URLSearchParams({
    bbox,
    layer: "mapnik",
    marker: `${point.lat},${point.lng}`,
  });
  return `https://www.openstreetmap.org/export/embed.html?${params.toString()}`;
}

export function openStreetMapLink(point: { lat: number; lng: number }): string {
  return `https://www.openstreetmap.org/?mlat=${point.lat}&mlon=${point.lng}#map=16/${point.lat}/${point.lng}`;
}

export async function resolveMapPoint(property: PublicProperty): Promise<MapPoint | null> {
  const saved = listingCoordinates(property);
  if (saved) {
    return {
      ...saved,
      source: "listing",
      label: "Map pin from the coordinates saved on this listing.",
    };
  }

  for (const query of mapSearchQueries(property)) {
    const point = await geocode(query);
    if (point) {
      return {
        ...point,
        source: "address",
        label: "Approximate pin from the listing address and area. Exact coordinates are not saved on this listing.",
      };
    }
  }

  return null;
}

async function geocode(query: string): Promise<{ lat: number; lng: number } | null> {
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(query)}`,
      {
        headers: {
          Accept: "application/json",
          "User-Agent": "RealEstateSaaS/1.0 (agency listing map)",
        },
        cache: "no-store",
      },
    );
    if (!response.ok) {
      return null;
    }
    const results = (await response.json().catch(() => [])) as Array<{ lat?: string; lon?: string }>;
    const lat = asCoordinate(results[0]?.lat);
    const lng = asCoordinate(results[0]?.lon);
    if (lat === null || lng === null) {
      return null;
    }
    return { lat, lng };
  } catch {
    return null;
  }
}
