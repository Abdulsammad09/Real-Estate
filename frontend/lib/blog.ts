import { laravelUrl } from "@/lib/session";
import { getRequestHost } from "@/lib/site-api";

export type PublicBlogPost = {
  title: string;
  slug: string;
  excerpt: string | null;
  content?: string | null;
  published_at: string | null;
  meta_title: string;
  meta_description: string | null;
};

export async function getBlogPosts(): Promise<{ status: number; posts: PublicBlogPost[]; message?: string }> {
  const host = await getRequestHost();
  const response = await fetch(laravelUrl("/api/v1/site/blog"), {
    headers: { Accept: "application/json", "X-Tenant-Host": host },
    cache: "no-store",
  });
  const payload = (await response.json().catch(() => ({}))) as { data?: PublicBlogPost[]; message?: string };
  return { status: response.status, posts: payload.data ?? [], message: payload.message };
}

export async function getBlogPost(slug: string): Promise<{ status: number; post: PublicBlogPost | null; message?: string }> {
  const host = await getRequestHost();
  const response = await fetch(laravelUrl(`/api/v1/site/blog/${encodeURIComponent(slug)}`), {
    headers: { Accept: "application/json", "X-Tenant-Host": host },
    cache: "no-store",
  });
  const payload = (await response.json().catch(() => ({}))) as { data?: PublicBlogPost; message?: string };
  return { status: response.status, post: payload.data ?? null, message: payload.message };
}
