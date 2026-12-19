import {
  classifyHost as classifyAppHost,
  normalizeHost as normalizeAppHost,
  type HostKind as AppHostKind,
} from "@/lib/hosts";

export type HostKind = AppHostKind;

export function normalizeHost(host: string | null | undefined): string {
  return normalizeAppHost((host ?? "").split(",")[0] ?? "");
}

export function classifyHost(host: string): HostKind {
  return classifyAppHost(normalizeHost(host));
}

export function requestHost(headersList: Headers): string {
  return normalizeHost(headersList.get("x-tenant-host") ?? headersList.get("x-forwarded-host") ?? headersList.get("host"));
}

export function requestOrigin(headersList: Headers, host = requestHost(headersList)): string {
  const proto =
    headersList.get("x-forwarded-proto") ??
    (host === "localhost" || host.endsWith(".localhost") ? "http" : "https");
  const rawHost = (headersList.get("x-forwarded-host") ?? headersList.get("host") ?? host).split(",")[0]?.trim() ?? host;
  const portMatch = rawHost.match(/:(\d+)$/);
  const port = portMatch?.[1];
  const needsPort = Boolean(port && port !== "80" && port !== "443");

  return `${proto}://${host}${needsPort ? `:${port}` : ""}`;
}
