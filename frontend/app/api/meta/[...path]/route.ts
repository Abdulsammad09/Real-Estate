import { NextRequest, NextResponse } from "next/server";
import { laravelUrl } from "@/lib/session";

export async function GET(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  const response = await fetch(laravelUrl(`/api/v1/meta/${path.join("/")}${request.nextUrl.search}`), {
    headers: { Accept: "application/json" },
    cache: "no-store",
  });
  const text = await response.text();

  return new NextResponse(text, {
    status: response.status,
    headers: { "Content-Type": response.headers.get("Content-Type") ?? "application/json" },
  });
}
