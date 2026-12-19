import { NextRequest, NextResponse } from "next/server";
import { agencyHost } from "@/lib/hosts";
import { laravelFetch } from "@/lib/laravel";

const TENANT_COOKIE = "saas_tenant_host";

async function proxy(request: NextRequest, path: string[]) {
  const search = request.nextUrl.search;
  const target = `/api/v1/panel/${path.join("/")}${search}`;
  const host = request.cookies.get("saas_admin_tenant")?.value
    ?? request.cookies.get(TENANT_COOKIE)?.value
    ?? request.headers.get("host")
    ?? "";

  const init: RequestInit = {
    method: request.method,
    headers: { "X-Tenant-Host": host },
  };

  if (request.method !== "GET" && request.method !== "HEAD") {
    const contentType = request.headers.get("content-type") ?? "";
    if (contentType.includes("multipart/form-data")) {
      init.body = await request.formData();
      init.headers = { "X-Tenant-Host": host };
    } else {
      init.body = await request.text();
      init.headers = {
        "X-Tenant-Host": host,
        "Content-Type": "application/json",
      };
    }
  }

  const response = await laravelFetch(target, init);
  const text = await response.text();
  const result = new NextResponse(text, {
    status: response.status,
    headers: { "Content-Type": response.headers.get("Content-Type") ?? "application/json" },
  });

  if (request.method === "PUT" && path.join("/") === "settings/subdomain" && response.ok) {
    try {
      const payload = JSON.parse(text) as { data?: { subdomain?: string } };
      const subdomain = payload.data?.subdomain?.trim().toLowerCase();
      if (subdomain) {
        result.cookies.set(TENANT_COOKIE, agencyHost(subdomain), {
          httpOnly: true,
          sameSite: "lax",
          secure: process.env.NODE_ENV === "production",
          path: "/",
        });
      }
    } catch {
      // Keep the existing tenant cookie if the API body is not JSON.
    }
  }

  return result;
}

export async function GET(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  return proxy(request, path);
}

export async function POST(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  return proxy(request, path);
}

export async function PUT(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  return proxy(request, path);
}

export async function PATCH(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  return proxy(request, path);
}

export async function DELETE(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  return proxy(request, path);
}
