import { NextRequest, NextResponse } from "next/server";
import { laravelFetch } from "@/lib/laravel";

async function proxy(request: NextRequest, path: string[]) {
  const search = request.nextUrl.search;
  const target = `/api/v1/admin/${path.join("/")}${search}`;
  const contentType = request.headers.get("content-type") ?? "";

  const init: RequestInit = { method: request.method };

  if (request.method !== "GET" && request.method !== "HEAD") {
    init.body = contentType.includes("multipart/form-data")
      ? await request.formData()
      : await request.text();
    if (!contentType.includes("multipart/form-data")) {
      init.headers = { "Content-Type": "application/json" };
    }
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
