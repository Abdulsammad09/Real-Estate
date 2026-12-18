import { NextRequest, NextResponse } from "next/server";
import { laravelFetch } from "@/lib/laravel";

const TENANT_COOKIE = "saas_tenant_host";

async function proxy(request: NextRequest, path: string[]) {
  const search = request.nextUrl.search;
  const target = `/api/v1/panel/${path.join("/")}${search}`;
  const host = request.cookies.get(TENANT_COOKIE)?.value ?? request.headers.get("host") ?? "";

  const init: RequestInit = {
    method: request.method,
    headers: { "X-Tenant-Host": host },
  };

  if (request.method !== "GET" && request.method !== "HEAD") {
    init.body = await request.text();
    init.headers = {
      "X-Tenant-Host": host,
      "Content-Type": "application/json",
    };
  }

  const response = await laravelFetch(target, init);
  const text = await response.text();

  return new NextResponse(text, {
    status: response.status,
    headers: { "Content-Type": response.headers.get("Content-Type") ?? "application/json" },
  });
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
