"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { panelSend } from "@/lib/panel-api";

type PageRow = {
  id: number;
  title: string;
  slug: string;
  is_published: boolean;
  show_in_menu: boolean;
};

export default function PanelPagesPage() {
  const [rows, setRows] = useState<PageRow[]>([]);
  const [error, setError] = useState("");
  const [forbidden, setForbidden] = useState(false);

  async function load() {
    const meResponse = await fetch("/api/auth/me");
    const mePayload = await meResponse.json();
    const role = mePayload.data?.role ?? mePayload.role;
    if (role && role !== "agency_owner") {
      setForbidden(true);
      setError("Only the agency owner can manage pages.");
      return;
    }

    const response = await fetch("/api/panel/pages");
    const payload = await response.json();
    if (!response.ok) {
      setError(payload.message ?? "Could not load pages.");
      return;
    }
    setRows(payload.data ?? []);
  }

  useEffect(() => {
    void load();
  }, []);

  async function remove(id: number) {
    const response = await panelSend(`pages/${id}`, "DELETE");
    const payload = await response.json();
    if (!response.ok) {
      setError(payload.message ?? "Could not delete the page.");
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
        <h1 className="text-2xl font-semibold">Pages</h1>
        <Link href="/panel/pages/new" className="inline-flex h-8 items-center rounded-lg bg-primary px-3 text-sm text-primary-foreground">
          Add page
        </Link>
      </div>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Title</TableHead>
            <TableHead>Slug</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Menu</TableHead>
            <TableHead></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={5} className="text-muted-foreground">
                No pages yet.
              </TableCell>
            </TableRow>
          ) : null}
          {rows.map((page) => (
            <TableRow key={page.id}>
              <TableCell>{page.title}</TableCell>
              <TableCell>/{page.slug}</TableCell>
              <TableCell>
                <Badge variant={page.is_published ? "default" : "outline"}>{page.is_published ? "published" : "draft"}</Badge>
              </TableCell>
              <TableCell>{page.show_in_menu ? "Shown" : "Hidden"}</TableCell>
              <TableCell className="flex flex-wrap gap-2">
                <Link href={`/panel/pages/${page.id}`} className="inline-flex h-8 items-center rounded-lg border px-3 text-sm">
                  Edit
                </Link>
                <Button size="sm" variant="outline" onClick={() => remove(page.id)}>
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
