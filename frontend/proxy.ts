import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { apexHostForWww, classifyHost } from "@/lib/hosts";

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
    return handleTenant(request, pathname, host);
  }

  return applyAuth(request, pathname);
}

async function handleTenant(request: NextRequest, pathname: string, host: string) {
  if (pathname.startsWith("/panel")) {
    return applyAuth(request, pathname);
  }

  if (pathname.startsWith("/admin")) {
    return rewriteWithStatus(request, "/website-not-found", 404);
  }

  if (INTERNAL_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))) {
    return NextResponse.next();
  }

  const lookup = await lookupTenant(host);

  if (lookup === "not_found") {
    return rewriteWithStatus(request, "/website-not-found", 404);
  }

  if (lookup === "unavailable") {
    return rewriteWithStatus(request, "/website-unavailable", 503);
  }

  const destination = pathname === "/" ? "/site" : `/site${pathname}`;
  return NextResponse.rewrite(new URL(destination, request.url));
}

function applyAuth(request: NextRequest, pathname: string) {
  const token = request.cookies.get("saas_token")?.value;

  if (pathname.startsWith("/admin") && pathname !== "/admin/login" && !token) {
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }

  if (pathname.startsWith("/panel") && pathname !== "/panel/login" && !token) {
    return NextResponse.redirect(new URL("/panel/login", request.url));
  }

  return NextResponse.next();
}

function rewriteWithStatus(request: NextRequest, pathname: string, status: number) {
  return NextResponse.rewrite(new URL(pathname, request.url), { status });
}

async function lookupTenant(host: string): Promise<"ok" | "not_found" | "unavailable"> {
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
      return "not_found";
    }

    if (response.status === 503) {
      return "unavailable";
    }

    if (!response.ok) {
      return "unavailable";
    }

    return "ok";
  } catch {
    return "unavailable";
  }
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
