import { NextResponse } from "next/server";
import { laravelUrl } from "@/lib/session";

export async function POST(request: Request) {
  let body: {
    email?: string;
    token?: string;
    password?: string;
    password_confirmation?: string;
    tenant_host?: string;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Invalid request body." }, { status: 400 });
  }

  const requestHost = request.headers.get("host") ?? "localhost";
  const tenantHost = typeof body.tenant_host === "string" && body.tenant_host.trim() !== ""
    ? body.tenant_host.trim().toLowerCase()
    : requestHost;

  const response = await fetch(laravelUrl("/api/v1/auth/accept-invite"), {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      "X-Tenant-Host": tenantHost,
    },
    body: JSON.stringify({
      email: body.email,
      token: body.token,
      password: body.password,
      password_confirmation: body.password_confirmation,
    }),
  });

  const payload = await response.json();
  return NextResponse.json(payload, { status: response.status });
}
