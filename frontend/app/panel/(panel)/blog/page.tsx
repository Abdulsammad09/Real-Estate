"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { panelSend } from "@/lib/panel-api";

type PostRow = {
  id: number;
  title: string;
  slug: string;
  is_published: boolean;
};

export default function PanelBlogPage() {
  const [rows, setRows] = useState<PostRow[]>([]);
  const [error, setError] = useState("");
  const [forbidden, setForbidden] = useState(false);

  async function load() {
    const meResponse = await fetch("/api/auth/me");
    const mePayload = await meResponse.json();
    const role = mePayload.data?.role ?? mePayload.role;
    if (role && role !== "agency_owner") {
      setForbidden(true);
      setError("Only the agency owner can manage the blog.");
      return;
    }

    const response = await fetch("/api/panel/blog-posts");
    const payload = await response.json();
    if (!response.ok) {
      setError(payload.message ?? "Could not load posts.");
      return;
    }
    setRows(payload.data ?? []);
  }

  useEffect(() => {
    void load();
  }, []);

  async function remove(id: number) {
    const response = await panelSend(`blog-posts/${id}`, "DELETE");
    const payload = await response.json();
    if (!response.ok) {
      setError(payload.message ?? "Could not delete the post.");
      return;
    }
    setError("");
    await load();
  }

  if (forbidden) {
    return <p className="text-sm text-destructive">{error}</p>;
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Blog</h1>
        <Link href="/panel/blog/new" className="inline-flex h-8 items-center rounded-lg bg-primary px-3 text-sm text-primary-foreground">
          Add post
        </Link>
      </div>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Title</TableHead>
            <TableHead>Slug</TableHead>
            <TableHead>Status</TableHead>
            <TableHead></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={4} className="text-muted-foreground">
                No posts yet.
              </TableCell>
            </TableRow>
          ) : null}
          {rows.map((post) => (
            <TableRow key={post.id}>
              <TableCell>{post.title}</TableCell>
              <TableCell>/blog/{post.slug}</TableCell>
              <TableCell>
                <Badge variant={post.is_published ? "default" : "outline"}>{post.is_published ? "published" : "draft"}</Badge>
              </TableCell>
              <TableCell className="flex flex-wrap gap-2">
                <Link href={`/panel/blog/${post.id}`} className="inline-flex h-8 items-center rounded-lg border px-3 text-sm">
                  Edit
                </Link>
                <Button size="sm" variant="outline" onClick={() => remove(post.id)}>
                  Delete
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
