import type { Metadata } from "next";
import { SiteLink } from "@/components/site/site-path";
import { getBlogPosts } from "@/lib/blog";
import { tenantMetadata } from "@/lib/seo/metadata";
import { getSiteCopy } from "@/lib/site-locale-server";

export function generateMetadata(): Promise<Metadata> {
  return tenantMetadata({
    title: "Blog",
    description: "News and notes from this agency.",
    path: "/blog",
  });
}

export default async function SiteBlogPage() {
  const [{ posts, status, message }, t] = await Promise.all([getBlogPosts(), getSiteCopy()]);

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-10">
      <div className="grid gap-2">
        <h1 className="text-3xl font-semibold text-slate-900">{t.blog}</h1>
        <p className="text-sm text-slate-600">{t.blogCopy}</p>
      </div>
      {status >= 400 ? (
        <p className="text-sm text-destructive">{message ?? t.couldNotLoad}</p>
      ) : posts.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-600">{t.blogEmpty}</p>
      ) : (
        <div className="grid gap-4">
          {posts.map((post) => (
            <article key={post.slug} className="rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="text-xl font-semibold text-slate-900">
                <SiteLink href={`/blog/${post.slug}`} className="hover:underline">{post.title}</SiteLink>
              </h2>
              {post.excerpt ? <p className="mt-2 text-sm text-slate-600">{post.excerpt}</p> : null}
              <SiteLink href={`/blog/${post.slug}`} className="mt-3 inline-block text-sm font-medium underline">
                {t.readPost}
              </SiteLink>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
