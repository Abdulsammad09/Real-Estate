import type { Metadata } from "next";
import { SiteLink } from "@/components/site/site-path";
import { notFound } from "next/navigation";
import { getBlogPost } from "@/lib/blog";
import { tenantMetadata } from "@/lib/seo/metadata";
import { getSiteCopy } from "@/lib/site-locale-server";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const result = await getBlogPost(slug);

  return tenantMetadata({
    title: result.post?.meta_title ?? result.post?.title ?? "Post not found",
    description: result.post?.meta_description ?? result.post?.excerpt ?? undefined,
    path: `/blog/${slug}`,
    noindex: !result.post,
  });
}

export default async function SiteBlogPostPage({ params }: PageProps) {
  const { slug } = await params;
  const [{ post, status, message }, t] = await Promise.all([getBlogPost(slug), getSiteCopy()]);

  if (status === 404 || !post) {
    notFound();
  }

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-10">
      <p className="text-sm text-slate-500">
        <SiteLink href="/blog" className="hover:underline">{t.blog}</SiteLink>
      </p>
      <h1 className="text-3xl font-semibold text-slate-900">{post.title}</h1>
      {message && status >= 400 ? <p className="text-sm text-destructive">{message}</p> : null}
      <article
        className="max-w-none text-slate-700 [&_a]:underline [&_h2]:mt-6 [&_h2]:text-xl [&_h2]:font-semibold [&_p]:mt-3 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5"
        dangerouslySetInnerHTML={{ __html: post.content ?? "" }}
      />
    </main>
  );
}
