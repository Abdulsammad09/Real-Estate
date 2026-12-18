"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { panelSend } from "@/lib/panel-api";

type Property = {
  id: number;
  reference_code: string;
  title: string;
  purpose: string;
  status: string;
  price: number | null;
  area_sqft: number | null;
  is_featured: boolean;
};

export default function PanelPropertiesPage() {
  const [rows, setRows] = useState<Property[]>([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  async function load() {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (status) params.set("status", status);
    const response = await fetch(`/api/panel/properties?${params.toString()}`);
    const payload = await response.json();
    if (!response.ok) {
      setError(payload.message ?? "Could not load properties.");
      return;
    }
    setRows(payload.data ?? []);
  }

  useEffect(() => {
    load();
  }, []);

  async function changeStatus(id: number, next: string) {
    const response = await panelSend(`properties/${id}/status`, "PATCH", { status: next });
    const payload = await response.json();
    if (!response.ok) {
      setError(payload.message ?? "Could not update status.");
      return;
    }
    setError("");
    await load();
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Properties</h1>
        <Link href="/panel/properties/new" className="inline-flex h-8 items-center rounded-lg bg-primary px-3 text-sm text-primary-foreground">
          Add property
        </Link>
      </div>
      <div className="flex flex-wrap gap-3">
        <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search title or reference" className="max-w-xs" />
        <select className="h-9 rounded-lg border border-input bg-transparent px-3 text-sm" value={status} onChange={(event) => setStatus(event.target.value)}>
          <option value="">All statuses</option>
          <option value="draft">Draft</option>
          <option value="published">Published</option>
          <option value="sold">Sold</option>
          <option value="rented">Rented</option>
          <option value="archived">Archived</option>
        </select>
        <Button type="button" variant="outline" onClick={() => load()}>Filter</Button>
      </div>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Reference</TableHead>
            <TableHead>Title</TableHead>
            <TableHead>Purpose</TableHead>
            <TableHead>Price</TableHead>
            <TableHead>Status</TableHead>
            <TableHead></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.id}>
              <TableCell>{row.reference_code}</TableCell>
              <TableCell>
                <Link href={`/panel/properties/${row.id}`} className="underline-offset-4 hover:underline">{row.title}</Link>
              </TableCell>
              <TableCell>{row.purpose}</TableCell>
              <TableCell>{row.price ?? "—"}</TableCell>
              <TableCell><Badge>{row.status}</Badge></TableCell>
              <TableCell className="flex gap-2">
                {row.status === "draft" ? <Button size="sm" onClick={() => changeStatus(row.id, "published")}>Publish</Button> : null}
                {row.status === "published" && row.purpose === "sale" ? <Button size="sm" variant="outline" onClick={() => changeStatus(row.id, "sold")}>Sold</Button> : null}
                {row.status === "published" && row.purpose === "rent" ? <Button size="sm" variant="outline" onClick={() => changeStatus(row.id, "rented")}>Rented</Button> : null}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
