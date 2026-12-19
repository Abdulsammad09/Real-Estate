import { NextResponse } from "next/server";
import { laravelFetch } from "@/lib/laravel";

const ADMIN_TENANT_COOKIE = "saas_admin_tenant";

export async function POST(request: Request) {
  const me = await laravelFetch("/api/v1/auth/me");
  if (!me.ok) {
    return NextResponse.json({ message: "Unauthenticated." }, { status: 401 });
  }

  const payload = (await me.json()) as { data?: { role?: string }; role?: string };
  const role = payload.data?.role ?? payload.role;
  if (role !== "super_admin") {
    return NextResponse.json({ message: "You are not allowed to do that." }, { status: 403 });
  }

  const body = (await request.json().catch(() => ({}))) as { host?: string };
  const host = typeof body.host === "string" ? body.host.trim().toLowerCase() : "";
  const result = NextResponse.json({ host: host || null });

  if (!host) {
    result.cookies.set(ADMIN_TENANT_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
    return result;
  }

  result.cookies.set(ADMIN_TENANT_COOKIE, host, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  });

  return result;
}
