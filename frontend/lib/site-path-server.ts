import { headers } from "next/headers";

export async function getSiteBase(): Promise<string> {
  const store = await headers();
  return store.get("x-site-base") ?? "";
}

export async function publicSiteBaseUrl(fallback: string): Promise<string> {
  const store = await headers();
  const siteBase = store.get("x-site-base") ?? "";
  if (!siteBase) {
    return fallback;
  }

  const host = (store.get("x-forwarded-host") ?? store.get("host") ?? "localhost").split(",")[0]?.trim() ?? "localhost";
  const proto = store.get("x-forwarded-proto") ?? (host.includes("localhost") ? "http" : "https");
  return `${proto}://${host}${siteBase}`;
}
