import { headers } from "next/headers";
import { laravelUrl } from "@/lib/session";

export type CmsMenuPage = {
  title: string;
  slug: string;
  show_in_menu: boolean;
  sort_order: number;
};

export type CmsPublicPage = {
  title: string;
  slug: string;
  content: string | null;
  show_in_menu: boolean;
  sort_order: number;
  meta_title: string;
  meta_description: string | null;
};

export type CmsSettings = {
  name: string;
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  address: string | null;
};

export async function cmsHost(): Promise<string> {
  const store = await headers();
  return store.get("x-tenant-host") ?? store.get("x-forwarded-host") ?? store.get("host") ?? "";
}

export function isTenantCmsHost(host: string): boolean {
  const hostname = host.split(":")[0]?.toLowerCase() ?? "";
  if (!hostname || hostname === "localhost" || hostname === "127.0.0.1" || hostname === "admin.localhost") {
    return false;
  }
  return hostname.includes(".");
}

export async function getCmsMenu(): Promise<CmsMenuPage[]> {
  const payload = await cmsFetch<{ data?: CmsMenuPage[] }>("/api/v1/site/pages");
  return Array.isArray(payload?.data) ? payload.data : [];
}

export async function getCmsPage(slug: string): Promise<{ status: number; page: CmsPublicPage | null; message?: string }> {
  const host = await cmsHost();
  const response = await fetch(laravelUrl(`/api/v1/site/pages/${encodeURIComponent(slug)}`), {
    headers: {
      Accept: "application/json",
      "X-Tenant-Host": host,
    },
    cache: "no-store",
  });
  const payload = (await response.json().catch(() => ({}))) as { data?: CmsPublicPage; message?: string };

  return {
    status: response.status,
    page: payload.data ?? null,
    message: payload.message,
  };
}

export async function getCmsSettings(): Promise<{ status: number; comingSoon: boolean; settings: CmsSettings | null; message?: string }> {
  const host = await cmsHost();
  const response = await fetch(laravelUrl("/api/v1/site/settings"), {
    headers: {
      Accept: "application/json",
      "X-Tenant-Host": host,
    },
    cache: "no-store",
  });
  const payload = (await response.json().catch(() => ({}))) as {
    coming_soon?: boolean;
    message?: string;
    data?: CmsSettings;
  };

  return {
    status: response.status,
    comingSoon: Boolean(payload.coming_soon),
    settings: payload.data ?? null,
    message: payload.message,
  };
}

async function cmsFetch<T>(path: string): Promise<T | null> {
  const host = await cmsHost();
  const response = await fetch(laravelUrl(path), {
    headers: {
      Accept: "application/json",
      "X-Tenant-Host": host,
    },
    cache: "no-store",
  });

  if (!response.ok) {
    return null;
  }

  return (await response.json()) as T;
}

export function telHref(phone: string | null | undefined): string | null {
  const digits = (phone ?? "").replace(/\D+/g, "");
  return digits ? `tel:+${digits.startsWith("92") ? digits : digits}` : null;
}

export function whatsappHref(phone: string | null | undefined): string | null {
  const digits = (phone ?? "").replace(/\D+/g, "");
  if (!digits) {
    return null;
  }
  const canonical = digits.startsWith("92") ? digits : digits.startsWith("0") ? `92${digits.slice(1)}` : digits;
  return `https://wa.me/${canonical}`;
}
