import { NextRequest, NextResponse } from "next/server";
import { agencyHost, agencySlugFromPath, isMainHost, isPublicSiteSlug, subdomainFromTenantHost } from "@/lib/hosts";
import { laravelUrl } from "@/lib/session";

const ALLOWED_PATH =
  /^(settings|home|leads|viewing-requests|track-click|saved-searches(?:\/unsubscribe)?|shortlist|pages(?:\/[A-Za-z0-9-]+)?|properties(?:\/[A-Za-z0-9-]+(?:\/(?:similar|reviews))?)?|agents(?:\/\d+)?)$/;

async function proxy(request: NextRequest, path: string[]) {
  const joined = path.join("/");
  if (!ALLOWED_PATH.test(joined)) {
    return NextResponse.json({ message: "Not found." }, { status: 404 });
  }

  const host = tenantHostFrom(request);
  if (!(await publicSiteAllowed(host))) {
    return NextResponse.json({ message: "Not found." }, { status: 404 });
  }
  const search = request.nextUrl.search;
  const init: RequestInit = {
    method: request.method,
    headers: {
      Accept: "application/json",
      "X-Tenant-Host": host,
    },
    cache: "no-store",
  };

  if (request.method !== "GET" && request.method !== "HEAD") {
    init.body = await request.text();
    init.headers = {
      Accept: "application/json",
      "Content-Type": "application/json",
      "X-Tenant-Host": host,
    };
  }

  const response = await fetch(laravelUrl(`/api/v1/site/${joined}${search}`), init);
  const text = await response.text();

  return new NextResponse(text, {
    status: response.status,
    headers: { "Content-Type": response.headers.get("Content-Type") ?? "application/json" },
  });
}

async function publicSiteAllowed(host: string): Promise<boolean> {
  const hostSlug = subdomainFromTenantHost(host);
  if (hostSlug) {
    return isPublicSiteSlug(hostSlug);
  }

  if (!host || isMainHost(host)) {
    return false;
  }

  try {
    const response = await fetch(laravelUrl("/api/v1/tenant/current"), {
      headers: { Accept: "application/json", "X-Tenant-Host": host },
      cache: "no-store",
    });
    if (!response.ok) {
      return false;
    }
    const payload = (await response.json().catch(() => ({}))) as { subdomain?: string | null };
    return isPublicSiteSlug(payload.subdomain);
  } catch {
    return false;
  }
}

function tenantHostFrom(request: NextRequest): string {
  const explicit = request.headers.get("x-tenant-host");
  if (explicit) {
    return explicit;
  }

  const referer = request.headers.get("referer");
  if (referer) {
    try {
      const url = new URL(referer);
      const slug = agencySlugFromPath(url.pathname);
      if (slug && isMainHost(url.host)) {
        return agencyHost(slug);
      }
    } catch {
      // Fall through to the Origin header when the referer is not a URL.
    }
  }

  const origin = request.headers.get("origin");
  if (origin) {
    try {
      const url = new URL(origin);
      if (url.host && !isMainHost(url.host)) {
        return url.host;
      }
    } catch {
      // Fall through to the referer host when the Origin header is not a URL.
    }
  }

  if (referer) {
    try {
      const url = new URL(referer);
      if (url.host) {
        return url.host;
      }
    } catch {
      // Fall through to the request host when the referer is not a URL.
    }
  }

  return request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "";
}

export async function GET(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  return proxy(request, path);
}

export async function POST(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  return proxy(request, path);
}
