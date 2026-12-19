import { baseDomain } from "@/lib/hosts";
import { publicTenantHostFromLocation } from "@/lib/site-path";

export function siteFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);

  if (typeof window !== "undefined") {
    const tenantHost = publicTenantHostFromLocation(
      window.location.pathname,
      window.location.hostname,
      baseDomain(),
    );
    if (tenantHost) {
      headers.set("X-Tenant-Host", tenantHost);
    }
  }

  return fetch(input, { ...init, headers });
}
