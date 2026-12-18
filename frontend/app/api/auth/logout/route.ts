import { NextResponse } from "next/server";
import { laravelFetch } from "@/lib/laravel";
import { TOKEN_COOKIE } from "@/lib/session";

export async function POST() {
  await laravelFetch("/api/v1/auth/logout", { method: "POST" });

  const result = NextResponse.json({ message: "Logged out." });
  result.cookies.set(TOKEN_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
  result.cookies.set("saas_tenant_host", "", { httpOnly: true, path: "/", maxAge: 0 });
  return result;
}
