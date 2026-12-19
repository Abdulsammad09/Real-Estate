"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { panelSend } from "@/lib/panel-api";

type PageRecord = {
  id: number;
  title: string;
  slug: string;
  content: string | null;
  is_published: boolean;
  show_in_menu: boolean;
  sort_order: number;
  meta_title: string | null;
  meta_description: string | null;
};

export function PageForm({ pageId }: { pageId?: string }) {
  const router = useRouter();
  const [page, setPage] = useState<PageRecord | null>(null);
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
        setError("Only the agency owner can manage pages.");
        return;
      }

      if (!pageId) {
        return;
      }

      const response = await fetch(`/api/panel/pages/${pageId}`);
      const payload = await response.json();
      if (!response.ok) {
        setError(payload.message ?? "Could not load the page.");
        return;
      }
      setPage(payload.data);
    }

    void boot();
  }, [pageId]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const body = {
      title: form.get("title"),
      slug: form.get("slug") || form.get("title"),
      content: form.get("content"),
      is_published: form.get("is_published") === "on",
      show_in_menu: form.get("show_in_menu") === "on",
      sort_order: Number(form.get("sort_order") || 0),
      meta_title: form.get("meta_title") || null,
      meta_description: form.get("meta_description") || null,
    };

    const response = await panelSend(pageId ? `pages/${pageId}` : "pages", pageId ? "PUT" : "POST", body);
    const payload = await response.json();
    setPending(false);

    if (!response.ok) {
      setError(payload.message ?? Object.values(payload.errors ?? {}).flat().join(" ") ?? "Could not save the page.");
      return;
    }

    router.push("/panel/pages");
    router.refresh();
  }

  if (forbidden) {
    return <p className="text-sm text-destructive">{error}</p>;
  }

  if (pageId && !page && !error) {
    return <p className="text-sm text-muted-foreground">Loading page...</p>;
  }

  return (
    <form className="grid max-w-3xl gap-4 rounded-xl border bg-background p-4" onSubmit={onSubmit}>
      <div className="flex flex-col gap-2">
        <Label htmlFor="title">Title</Label>
        <Input id="title" name="title" required defaultValue={page?.title ?? ""} />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="slug">Slug</Label>
        <Input id="slug" name="slug" defaultValue={page?.slug ?? ""} placeholder="about" />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="content">Content</Label>
        <Textarea id="content" name="content" rows={10} defaultValue={page?.content ?? ""} />
        <p className="text-xs text-muted-foreground">Basic HTML is allowed. Scripts and unsafe tags are removed on save.</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="meta_title">Meta title</Label>
          <Input id="meta_title" name="meta_title" defaultValue={page?.meta_title ?? ""} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="sort_order">Sort order</Label>
          <Input id="sort_order" name="sort_order" type="number" min={0} defaultValue={page?.sort_order ?? 0} />
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="meta_description">Meta description</Label>
        <Textarea id="meta_description" name="meta_description" rows={3} defaultValue={page?.meta_description ?? ""} />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="is_published" defaultChecked={page?.is_published ?? true} />
        Published
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="show_in_menu" defaultChecked={page?.show_in_menu ?? false} />
        Show in menu
      </label>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <Button type="submit" disabled={pending}>
        {pending ? "Saving..." : "Save page"}
      </Button>
    </form>
  );
}
