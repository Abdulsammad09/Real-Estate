export function withSiteBase(base: string, href: string): string {
  if (!base || !href.startsWith("/") || href.startsWith("//")) {
    return href;
  }

  if (href === base || href.startsWith(`${base}/`) || href.startsWith(`${base}?`) || href.startsWith(`${base}#`)) {
    return href;
  }

  return href === "/" ? base : `${base}${href}`;
}

export function publicTenantHostFromLocation(pathname: string, hostname: string, baseDomain: string): string | null {
  const segment = pathname.split("/").filter(Boolean)[0] ?? "";
  if (segment && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(segment)) {
    const reserved = new Set([
      "admin", "panel", "api", "signup", "buy", "rent", "contact", "login", "site", "embed",
    ]);
    if (!reserved.has(segment) && (hostname === "localhost" || hostname === "127.0.0.1" || hostname === baseDomain || !hostname.includes("."))) {
      return `${segment}.${baseDomain}`;
    }
  }

  if (hostname && hostname !== "localhost" && hostname !== "127.0.0.1") {
    return hostname;
  }

  return null;
}
