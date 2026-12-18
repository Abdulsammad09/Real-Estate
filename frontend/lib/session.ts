import { cookies } from "next/headers";

export const TOKEN_COOKIE = "saas_token";

export async function getToken(): Promise<string | undefined> {
  const store = await cookies();
  return store.get(TOKEN_COOKIE)?.value;
}

export function laravelUrl(path: string): string {
  const base = process.env.LARAVEL_API_URL ?? "http://127.0.0.1:8000";
  return `${base.replace(/\/$/, "")}${path}`;
}
