import { laravelUrl } from "@/lib/session";
import {
  API_FILTER_KEYS,
  filtersFromSearchParams,
  firstParam,
  pageHref,
  searchQuery,
  type MetaItem,
  type SearchFilters,
} from "@/lib/search-query";
import { getRequestHost, type SiteListing } from "@/lib/site-api";

export type { MetaItem, SearchFilters };
export { filtersFromSearchParams, firstParam, pageHref, searchQuery };

export type SearchResult = {
  data: SiteListing[];
  meta?: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
  message?: string;
};

export async function metaGet<T>(path: string): Promise<T[]> {
  const response = await fetch(laravelUrl(`/api/v1/meta/${path}`), {
    headers: { Accept: "application/json" },
    cache: "no-store",
  });
  if (!response.ok) {
    return [];
  }
  const payload = (await response.json()) as { data?: T[] };
  return Array.isArray(payload.data) ? payload.data : [];
}

export async function searchPublishedListings(filters: SearchFilters): Promise<{
  ok: boolean;
  status: number;
  payload: SearchResult;
}> {
  const host = await getRequestHost();
  const query = searchQuery(filters, API_FILTER_KEYS);
  const response = await fetch(laravelUrl(`/api/v1/site/properties${query ? `?${query}` : ""}`), {
    headers: {
      Accept: "application/json",
      "X-Tenant-Host": host,
    },
    cache: "no-store",
  });

  const payload = (await response.json().catch(() => ({ data: [] }))) as SearchResult;
  return { ok: response.ok, status: response.status, payload };
}
