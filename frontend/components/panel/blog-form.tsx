"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { panelSend } from "@/lib/panel-api";

type PostRecord = {
  id: number;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string | null;
  is_published: boolean;
  meta_title: string | null;
  meta_description: string | null;
};

export function BlogForm({ postId }: { postId?: string }) {
  const router = useRouter();
  const [post, setPost] = useState<PostRecord | null>(null);
  const [error, setError] = useState("");
  const [forbidden, setForbidden] = useState(false);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    async function boot() {
      const meResponse = await fetch("/api/auth/me");
      const mePayload = await meResponse.json();
      const role = mePayload.data?.role ?? mePayload.role;
      if (role && role !== "agency_owner") {
        setForbidden(true);
        setError("Only the agency owner can manage the blog.");
        return;
      }

      if (!postId) {
        return;
      }

      const response = await fetch(`/api/panel/blog-posts/${postId}`);
      const payload = await response.json();
      if (!response.ok) {
        setError(payload.message ?? "Could not load the post.");
        return;
      }
      setPost(payload.data);
    }

    void boot();
  }, [postId]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const body = {
      title: form.get("title"),
      slug: form.get("slug") || form.get("title"),
      excerpt: form.get("excerpt") || null,
      content: form.get("content"),
      is_published: form.get("is_published") === "on",
      meta_title: form.get("meta_title") || null,
      meta_description: form.get("meta_description") || null,
    };

    const response = await panelSend(postId ? `blog-posts/${postId}` : "blog-posts", postId ? "PUT" : "POST", body);
    const payload = await response.json();
    setPending(false);

    if (!response.ok) {
      setError(payload.message ?? Object.values(payload.errors ?? {}).flat().join(" ") ?? "Could not save the post.");
      return;
    }

    router.push("/panel/blog");
    router.refresh();
  }

  if (forbidden) {
    return <p className="text-sm text-destructive">{error}</p>;
  }

  if (postId && !post && !error) {
    return <p className="text-sm text-muted-foreground">Loading post...</p>;
  }

  return (
    <form className="grid max-w-2xl gap-4" onSubmit={onSubmit}>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <div className="grid gap-2">
        <Label htmlFor="title">Title</Label>
        <Input id="title" name="title" defaultValue={post?.title ?? ""} required />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="slug">Slug</Label>
        <Input id="slug" name="slug" defaultValue={post?.slug ?? ""} />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="excerpt">Excerpt</Label>
        <Input id="excerpt" name="excerpt" defaultValue={post?.excerpt ?? ""} />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="content">Content</Label>
        <Textarea id="content" name="content" rows={10} defaultValue={post?.content ?? ""} />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="meta_title">Meta title</Label>
        <Input id="meta_title" name="meta_title" defaultValue={post?.meta_title ?? ""} />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="meta_description">Meta description</Label>
        <Input id="meta_description" name="meta_description" defaultValue={post?.meta_description ?? ""} />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="is_published" defaultChecked={post?.is_published ?? false} />
        Publish on the public site
      </label>
      <Button type="submit" disabled={pending}>{pending ? "Saving..." : "Save post"}</Button>
    </form>
  );
}
