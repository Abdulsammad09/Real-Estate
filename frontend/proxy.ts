import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  agencyHost,
  agencySlugFromPath,
  apexHostForWww,
  classifyHost,
  isMainHost,
  isPublicSiteSlug,
  stripAgencyPrefix,
  subdomainFromTenantHost,
} from "@/lib/hosts";


const INTERNAL_PREFIXES = ["/website-not-found", "/website-unavailable", "/site"];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const host = request.headers.get("host") ?? "";
  const kind = classifyHost(host);

  if (kind === "www") {
    const apex = apexHostForWww(host);
    const redirectHost = apex === "localhost" ? "127.0.0.1" : apex;
    const port = request.nextUrl.port ? `:${request.nextUrl.port}` : "";
    const location = `${request.nextUrl.protocol}//${redirectHost}${port}${pathname}${request.nextUrl.search}`;
    if (apex === "localhost") {
      const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=${location}"><title>Redirecting</title></head><body><p><a href="${location}">Continue</a></p></body></html>`;
      return new NextResponse(html, {
        status: 200,
        headers: { "Content-Type": "text/html; charset=utf-8" },
      });
    }
    return NextResponse.redirect(location, 301);
  }

  if (kind === "unknown" || kind === "api") {
    return rewriteWithStatus(request, "/website-not-found", 404);
  }

  if (kind === "tenant") {
    return handleTenant(request, pathname, host, "");
  }

  if (isMainHost(host)) {
    const slug = agencySlugFromPath(pathname);
    if (slug) {
      return handleTenant(request, stripAgencyPrefix(pathname, slug), agencyHost(slug), `/${slug}`);
    }

    if (pathname === "/" || pathname === "/signup" || pathname === "/buy" || pathname.startsWith("/buy/") || pathname === "/rent" || pathname.startsWith("/rent/") || pathname === "/contact") {
      return rewriteWithStatus(request, "/website-not-found", 404);
    }
  }

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    const redirects: Record<string, string> = {
      "/admin": "/panel",
      "/admin/login": "/panel/login",
      "/admin/forgot-password": "/panel/forgot-password",
      "/admin/reset-password": "/panel/reset-password",
      "/admin/tenants": "/panel/agencies",
      "/admin/properties": "/panel/all-properties",
    };
    const target = redirects[pathname] ?? pathname.replace(/^\/admin/, "/panel");
    return NextResponse.redirect(new URL(`${target}${request.nextUrl.search}`, request.url));
  }

  return applyAuth(request, pathname);
}

async function handleTenant(request: NextRequest, pathname: string, tenantHost: string, siteBase: string) {
  if (pathname.startsWith("/panel")) {
    return applyAuth(request, request.nextUrl.pathname);
  }

  if (pathname.startsWith("/admin")) {
    return rewriteWithStatus(request, "/website-not-found", 404);
  }

  const hostSlug = subdomainFromTenantHost(tenantHost);
  if (hostSlug && !isPublicSiteSlug(hostSlug)) {
    return rewriteWithStatus(request, "/website-not-found", 404);
  }

  if (pathname === "/sitemap.xml" || pathname === "/robots.txt") {
    const url = request.nextUrl.clone();
    url.pathname = pathname;
    return NextResponse.rewrite(url, { request: { headers: tenantHeaders(request, tenantHost, siteBase) } });
  }

  if (pathname === "/embed" || pathname.startsWith("/embed/")) {
    const url = request.nextUrl.clone();
    url.pathname = pathname;
    return NextResponse.rewrite(url, { request: { headers: tenantHeaders(request, tenantHost, siteBase) } });
  }

  if (INTERNAL_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))) {
    return nextWithTenant(request, tenantHost, siteBase);
  }

  const lookup = await lookupTenant(tenantHost);

  if (lookup.kind === "not_found") {
    return rewriteWithStatus(request, "/website-not-found", 404);
  }

  if (lookup.kind === "unavailable") {
    return rewriteWithStatus(request, "/website-unavailable", 503);
  }

  if (!isPublicSiteSlug(lookup.subdomain)) {
    return rewriteWithStatus(request, "/website-not-found", 404);
  }

  if (lookup.redirectHost && siteBase === "") {
    const port = request.nextUrl.port ? `:${request.nextUrl.port}` : "";
    const location = `${request.nextUrl.protocol}//${lookup.redirectHost}${port}${pathname}${request.nextUrl.search}`;
    return NextResponse.redirect(location, 301);
  }

  const destination = pathname === "/" ? "/site" : `/site${pathname}`;
  const url = request.nextUrl.clone();
  url.pathname = destination;
  return NextResponse.rewrite(url, { request: { headers: tenantHeaders(request, tenantHost, siteBase) } });
}

function applyAuth(request: NextRequest, pathname: string) {
  const token = request.cookies.get("saas_token")?.value;

  const adminPublic = pathname === "/admin/login" || pathname === "/admin/forgot-password" || pathname === "/admin/reset-password";
  const panelPublic =
    pathname === "/panel/login" ||
    pathname === "/panel/forgot-password" ||
    pathname === "/panel/reset-password" ||
    pathname === "/panel/accept-invite";

  if (pathname.startsWith("/admin") && !adminPublic && !token) {
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }

  if (pathname.startsWith("/panel") && !panelPublic && !token) {
    return NextResponse.redirect(new URL("/panel/login", request.url));
  }

  return NextResponse.next();
}

function rewriteWithStatus(request: NextRequest, pathname: string, status: number) {
  return NextResponse.rewrite(new URL(pathname, request.url), { status });
}

function tenantHeaders(request: NextRequest, tenantHost: string, siteBase: string): Headers {
  const headers = new Headers(request.headers);
  headers.set("x-tenant-host", tenantHost);
  headers.set("x-site-base", siteBase);
  return headers;
}

function nextWithTenant(request: NextRequest, tenantHost: string, siteBase: string) {
  return NextResponse.next({ request: { headers: tenantHeaders(request, tenantHost, siteBase) } });
}

async function lookupTenant(host: string): Promise<{ kind: "ok" | "not_found" | "unavailable"; redirectHost: string | null; subdomain: string | null }> {
  const base = process.env.LARAVEL_API_URL ?? "http://127.0.0.1:8000";

  try {
    const response = await fetch(`${base.replace(/\/$/, "")}/api/v1/tenant/current`, {
      headers: {
        Accept: "application/json",
        "X-Tenant-Host": host,
      },
      cache: "no-store",
    });

    if (response.status === 404) {
      return { kind: "not_found", redirectHost: null, subdomain: null };
    }

    if (response.status === 503) {
      return { kind: "unavailable", redirectHost: null, subdomain: null };
    }

    if (!response.ok) {
      return { kind: "unavailable", redirectHost: null, subdomain: null };
    }

    const payload = (await response.json().catch(() => ({}))) as { redirect_host?: string | null; subdomain?: string | null };

    return { kind: "ok", redirectHost: payload.redirect_host ?? null, subdomain: payload.subdomain ?? null };
  } catch {
    return { kind: "unavailable", redirectHost: null, subdomain: null };
  }
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
