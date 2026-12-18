import { NextResponse } from "next/server";
import { laravelFetch } from "@/lib/laravel";

export async function GET() {
  const response = await laravelFetch("/api/v1/auth/me");
  const text = await response.text();

  return new NextResponse(text, {
    status: response.status,
    headers: { "Content-Type": response.headers.get("Content-Type") ?? "application/json" },
  });
}
