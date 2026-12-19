import { headers } from "next/headers";
import { fetchTenantSeo } from "@/lib/seo/fetch";
import { classifyHost, requestHost } from "@/lib/seo/host";
import { getSiteBase, publicSiteBaseUrl } from "@/lib/site-path-server";

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function sitemapXml(urls: Array<{ loc: string; lastmod?: string | null; changefreq?: string; priority?: number }>): string {
  const body = urls
    .map((url) => {
      const lastmod = url.lastmod ? `<lastmod>${escapeXml(url.lastmod)}</lastmod>` : "";
      const changefreq = url.changefreq ? `<changefreq>${escapeXml(url.changefreq)}</changefreq>` : "";
      const priority = url.priority !== undefined ? `<priority>${url.priority.toFixed(1)}</priority>` : "";

      return `<url><loc>${escapeXml(url.loc)}</loc>${lastmod}${changefreq}${priority}</url>`;
    })
    .join("");

  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${body}</urlset>`;
}

function xmlResponse(xml: string, status = 200): Response {
  return new Response(xml, {
    status,
    headers: {
      "Content-Type": "application/xml; charset=UTF-8",
      "Cache-Control": "no-store",
    },
  });
}

export async function GET() {
  const headerList = await headers();
  const host = requestHost(headerList);
  const kind = classifyHost(host);

  if (kind === "unknown" || kind === "admin" || kind === "www" || kind === "api") {
    return new Response("Website not found", { status: 404 });
  }

  if (kind === "marketing") {
    return new Response("Website not found", { status: 404 });
  }

  const result = await fetchTenantSeo(host);

  if (result.status === "not_found") {
    return new Response("Website not found", { status: 404 });
  }

  if (result.status === "unavailable") {
    return new Response("This website is currently unavailable", { status: 503 });
  }

  if (result.payload.coming_soon || result.payload.robots === "noindex") {
    return xmlResponse(sitemapXml([]));
  }

  const siteBase = await getSiteBase();
  const urls = result.payload.data.urls;
  if (!siteBase) {
    return xmlResponse(sitemapXml(urls));
  }

  const publicBase = (await publicSiteBaseUrl(result.payload.canonical_base_url)).replace(/\/$/, "");
  const tenantBase = result.payload.canonical_base_url.replace(/\/$/, "");
  return xmlResponse(
    sitemapXml(
      urls.map((url) => ({
        ...url,
        loc: url.loc.startsWith(tenantBase) ? `${publicBase}${url.loc.slice(tenantBase.length)}` : url.loc,
      })),
    ),
  );
}
