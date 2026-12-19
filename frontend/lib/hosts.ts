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

const RESERVED_PATHS = new Set<string>([
  ...RESERVED_SUBDOMAINS,
  "buy",
  "rent",
  "properties",
  "property",
  "contact",
  "plots",
  "saved",
  "saved-search",
  "cities",
  "city",
  "blog",
  "embed",
  "agents",
  "mortgage",
  "signup",
  "login",
  "forgot-password",
  "reset-password",
  "site",
  "website-not-found",
  "website-unavailable",
  "sitemap.xml",
  "robots.txt",
]);

export function isMainHost(hostHeader: string | null | undefined): boolean {
  const host = normalizeHost(hostHeader);
  return (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "::1" ||
    host === marketingHost() ||
    host === baseDomain()
  );
}

export const PUBLIC_SITE_SLUGS = ["alpha", "dar-estates"] as const;

export function isPublicSiteSlug(slug: string | null | undefined): boolean {
  const value = (slug ?? "").trim().toLowerCase();
  return (PUBLIC_SITE_SLUGS as readonly string[]).includes(value);
}

export function subdomainFromTenantHost(hostHeader: string | null | undefined): string | null {
  const host = normalizeHost(hostHeader);
  const suffix = `.${baseDomain()}`;
  if (!host.endsWith(suffix)) {
    return null;
  }

  const subdomain = host.slice(0, -suffix.length);
  if (!subdomain || subdomain.includes(".")) {
    return null;
  }

  return subdomain;
}

export function agencyHost(subdomain: string): string {
  return `${subdomain.trim().toLowerCase()}.${baseDomain()}`;
}

export function agencySlugFromPath(pathname: string): string | null {
  const segment = pathname.split("/").filter(Boolean)[0] ?? "";
  if (!segment || RESERVED_PATHS.has(segment) || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(segment)) {
    return null;
  }
  return segment;
}

export function stripAgencyPrefix(pathname: string, slug: string): string {
  const prefix = `/${slug}`;
  if (pathname === prefix) {
    return "/";
  }
  if (pathname.startsWith(`${prefix}/`)) {
    return pathname.slice(prefix.length) || "/";
  }
  return pathname;
}
