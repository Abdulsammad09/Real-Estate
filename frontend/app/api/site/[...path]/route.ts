import { NextRequest, NextResponse } from "next/server";
import { laravelUrl } from "@/lib/session";

const ALLOWED_PATH =
  /^(settings|home|leads|track-click|pages(?:\/[A-Za-z0-9-]+)?|properties(?:\/[A-Za-z0-9-]+(?:\/similar)?)?|agents(?:\/\d+)?)$/;

async function proxy(request: NextRequest, path: string[]) {
  const joined = path.join("/");
  if (!ALLOWED_PATH.test(joined)) {
    return NextResponse.json({ message: "Not found." }, { status: 404 });
  }

  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "";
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

export async function GET(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  return proxy(request, path);
}

export async function POST(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  return proxy(request, path);
}
