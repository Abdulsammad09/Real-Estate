import { NextResponse } from "next/server";
import { laravelUrl, TOKEN_COOKIE } from "@/lib/session";

const TENANT_COOKIE = "saas_tenant_host";

export async function POST(request: Request) {
  let body: { email?: string; password?: string; tenant_host?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Invalid request body." }, { status: 400 });
  }
  const requestHost = request.headers.get("host") ?? "admin.localhost";
  const tenantHost = typeof body.tenant_host === "string" ? body.tenant_host.trim().toLowerCase() : "";
  const host = tenantHost || (requestHost.startsWith("admin.") || requestHost.startsWith("localhost") ? "admin.localhost" : requestHost);

  const response = await fetch(laravelUrl("/api/v1/auth/login"), {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      "X-Tenant-Host": host,
    },
    body: JSON.stringify({
      email: body.email,
      password: body.password,
    }),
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

  if (payload.user?.role !== "super_admin") {
    result.cookies.set(TENANT_COOKIE, host, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
    });
  }

  return result;
}
