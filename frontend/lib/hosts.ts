export const RESERVED_SUBDOMAINS = [
  "www",
  "admin",
  "api",
  "app",
  "mail",
  "panel",
  "staging",
  "demo",
  "cdn",
  "static",
  "assets",
  "support",
  "billing",
  "docs",
  "help",
  "status",
  "preview",
  "dashboard",
  "saas",
  "ftp",
  "smtp",
  "webmail",
  "blog",
  "ns1",
] as const;

export type HostKind = "api" | "admin" | "marketing" | "www" | "tenant" | "unknown";

export function normalizeHost(host: string | null | undefined): string {
  return (host ?? "").trim().toLowerCase().replace(/:\d+$/, "");
}

function envHost(value: string | undefined, fallback: string): string {
  return normalizeHost(value || fallback);
}

export function marketingHost(): string {
  return envHost(process.env.NEXT_PUBLIC_MARKETING_HOST, "localhost");
}

export function adminHost(): string {
  return envHost(process.env.NEXT_PUBLIC_ADMIN_HOST, "admin.localhost");
}

export function baseDomain(): string {
  return envHost(process.env.NEXT_PUBLIC_BASE_DOMAIN, "localhost");
}

export function classifyHost(hostHeader: string | null | undefined): HostKind {
  const host = normalizeHost(hostHeader);

  if (!host) {
    return "unknown";
  }

  if (host === "api.localhost") {
    return "api";
  }

  if (host === "127.0.0.1" || host === "::1") {
    return "marketing";
  }

  if (host === adminHost()) {
    return "admin";
  }

  if (host === marketingHost() || host === baseDomain()) {
    return "marketing";
  }

  if (host === `www.${marketingHost()}` || host === `www.${baseDomain()}`) {
    return "www";
  }

  const base = baseDomain();
  const suffix = `.${base}`;

  if (host.endsWith(suffix)) {
    const subdomain = host.slice(0, -suffix.length);
    if (!subdomain || subdomain.includes(".")) {
      return "unknown";
    }
    if ((RESERVED_SUBDOMAINS as readonly string[]).includes(subdomain)) {
      return "unknown";
    }
    return "tenant";
  }

  return "tenant";
}

export function apexHostForWww(hostHeader: string | null | undefined): string {
  const host = normalizeHost(hostHeader);
  if (host === `www.${marketingHost()}`) {
    return marketingHost();
  }
  return baseDomain();
}
