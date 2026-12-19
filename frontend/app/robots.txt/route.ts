import { headers } from "next/headers";
import { fetchTenantSeo } from "@/lib/seo/fetch";
import { classifyHost, requestHost } from "@/lib/seo/host";

function textResponse(body: string, status = 200): Response {
  return new Response(body, {
    status,
    headers: {
      "Content-Type": "text/plain; charset=UTF-8",
      "Cache-Control": "no-store",
    },
  });
}

function robotsBody(lines: string[]): string {
  return `${lines.join("\n")}\n`;
}

export async function GET() {
  const headerList = await headers();
  const host = requestHost(headerList);
  const kind = classifyHost(host);

  if (kind === "unknown" || kind === "admin" || kind === "www" || kind === "api") {
    return new Response("Website not found", { status: 404 });
  }

  if (kind === "marketing") {
    return new Response("Website not found", { status: 404 });
  }

  const result = await fetchTenantSeo(host);

  if (result.status === "not_found") {
    return new Response("Website not found", { status: 404 });
  }

  if (result.status === "unavailable") {
    return new Response("This website is currently unavailable", { status: 503 });
  }

  const sitemap = `${result.payload.canonical_base_url.replace(/\/$/, "")}/sitemap.xml`;

  if (result.payload.coming_soon || result.payload.robots === "noindex") {
    return textResponse(
      robotsBody([
        "User-agent: *",
        "Disallow: /",
        `Sitemap: ${sitemap}`,
      ]),
    );
  }

  return textResponse(
    robotsBody([
      "User-agent: *",
      "Allow: /",
      "Disallow: /panel",
      "Disallow: /admin",
      `Sitemap: ${sitemap}`,
    ]),
  );
}
