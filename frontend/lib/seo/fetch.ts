import { laravelUrl } from "@/lib/session";
import { classifyHost, normalizeHost } from "@/lib/seo/host";
import type { PublicPropertySeo, SeoPayload } from "@/lib/seo/types";

export type SeoFetchResult =
  | { status: "ok"; payload: SeoPayload }
  | { status: "not_found" }
  | { status: "unavailable" };

async function siteFetch(host: string, path: string): Promise<Response> {
  return fetch(laravelUrl(path), {
    headers: {
      Accept: "application/json",
      "X-Tenant-Host": host,
    },
    cache: "no-store",
  });
}

export async function fetchTenantSeo(host: string): Promise<SeoFetchResult> {
  const normalized = normalizeHost(host);
  const kind = classifyHost(normalized);

  if (kind !== "tenant") {
    return { status: "not_found" };
  }

  const response = await siteFetch(normalized, "/api/v1/site/seo");

  if (response.status === 404) {
    return { status: "not_found" };
  }

  if (response.status === 503) {
    return { status: "unavailable" };
  }

  if (!response.ok) {
    return { status: "not_found" };
  }

  return { status: "ok", payload: (await response.json()) as SeoPayload };
}

export async function fetchTenantSettings(host: string): Promise<SeoFetchResult> {
  return fetchTenantSeo(host);
}

export async function fetchPublicProperty(host: string, slug: string): Promise<PublicPropertySeo | null> {
  const response = await siteFetch(normalizeHost(host), `/api/v1/site/properties/${encodeURIComponent(slug)}`);

  if (!response.ok) {
    return null;
  }

  const body = (await response.json()) as { data?: PublicPropertySeo };
  return body.data ?? null;
}
