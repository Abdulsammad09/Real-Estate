import { NextResponse } from "next/server";
import { laravelUrl } from "@/lib/session";

export async function POST(request: Request) {
  let body: { email?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Invalid request body." }, { status: 400 });
  }

  const response = await fetch(laravelUrl("/api/v1/auth/forgot-password"), {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email: body.email }),
  });

  const payload = await response.json().catch(() => ({ message: "Could not send the reset link." }));
  return NextResponse.json(payload, { status: response.status });
}
