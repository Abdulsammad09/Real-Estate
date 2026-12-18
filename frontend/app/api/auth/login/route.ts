import { NextResponse } from "next/server";
import { laravelUrl, TOKEN_COOKIE } from "@/lib/session";

export async function POST(request: Request) {
  const body = await request.json();
  const host = request.headers.get("host") ?? "admin.localhost";

  const response = await fetch(laravelUrl("/api/v1/auth/login"), {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      "X-Tenant-Host": host.startsWith("admin.") ? host : "admin.localhost",
    },
    body: JSON.stringify(body),
  });

  const payload = await response.json();

  if (!response.ok) {
    return NextResponse.json(payload, { status: response.status });
  }

  const result = NextResponse.json({ user: payload.user });
  result.cookies.set(TOKEN_COOKIE, payload.token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  });

  return result;
}
