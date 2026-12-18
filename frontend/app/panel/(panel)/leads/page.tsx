"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type Lead = {
  id: number;
  name: string;
  phone: string;
  email: string | null;
  source: string;
  status: string;
  created_at: string;
  property?: { title: string; reference_code: string } | null;
  agent?: { name: string } | null;
};

type TrackCounts = {
  whatsapp_click: number;
  call_click: number;
};

const statuses = ["new", "contacted", "interested", "visit_scheduled", "closed_won", "closed_lost"];
const sources = ["inquiry_form", "contact_page"];

export default function PanelLeadsPage() {
  const [rows, setRows] = useState<Lead[]>([]);
  const [counts, setCounts] = useState<TrackCounts>({ whatsapp_click: 0, call_click: 0 });
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [source, setSource] = useState("");
  const [error, setError] = useState("");

  async function load() {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (status) params.set("status", status);
    if (source) params.set("source", source);

    const [listResponse, countResponse] = await Promise.all([
      fetch(`/api/panel/leads?${params.toString()}`),
      fetch("/api/panel/leads/track-counts"),
    ]);
    const listPayload = await listResponse.json();
    const countPayload = await countResponse.json();

    if (!listResponse.ok) {
      setError(listPayload.message ?? "Could not load leads.");
      return;
    }

    setError("");
    setRows(listPayload.data ?? []);
    if (countResponse.ok) {
      setCounts(countPayload.data ?? { whatsapp_click: 0, call_click: 0 });
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function exportCsv() {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (status) params.set("status", status);
    if (source) params.set("source", source);
    const response = await fetch(`/api/panel/leads/export?${params.toString()}`);
    if (!response.ok) {
      setError("Could not export leads.");
      return;
    }
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "leads.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Leads</h1>
        <Button type="button" variant="outline" onClick={() => exportCsv()}>
          Export CSV
        </Button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border bg-background p-4">
          <p className="text-sm text-muted-foreground">WhatsApp clicks</p>
          <p className="text-2xl font-semibold">{counts.whatsapp_click}</p>
        </div>
        <div className="rounded-xl border bg-background p-4">
          <p className="text-sm text-muted-foreground">Call clicks</p>
          <p className="text-2xl font-semibold">{counts.call_click}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-3">
        <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name, phone, or email" className="max-w-xs" />
        <select className="h-9 rounded-lg border border-input bg-transparent px-3 text-sm" value={status} onChange={(event) => setStatus(event.target.value)}>
          <option value="">All statuses</option>
          {statuses.map((item) => (
            <option key={item} value={item}>{item.replaceAll("_", " ")}</option>
          ))}
        </select>
        <select className="h-9 rounded-lg border border-input bg-transparent px-3 text-sm" value={source} onChange={(event) => setSource(event.target.value)}>
          <option value="">All sources</option>
          {sources.map((item) => (
            <option key={item} value={item}>{item.replaceAll("_", " ")}</option>
          ))}
        </select>
        <Button type="button" variant="outline" onClick={() => load()}>Filter</Button>
      </div>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Phone</TableHead>
            <TableHead>Property</TableHead>
            <TableHead>Source</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Agent</TableHead>
            <TableHead></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.id}>
              <TableCell>
                <Link href={`/panel/leads/${row.id}`} className="underline-offset-4 hover:underline">{row.name}</Link>
              </TableCell>
              <TableCell>{row.phone}</TableCell>
              <TableCell>{row.property?.title ?? "General inquiry"}</TableCell>
              <TableCell>{row.source.replaceAll("_", " ")}</TableCell>
              <TableCell><Badge>{row.status.replaceAll("_", " ")}</Badge></TableCell>
              <TableCell>{row.agent?.name ?? "—"}</TableCell>
              <TableCell className="flex gap-2">
                <a href={`https://wa.me/${row.phone.replace("+", "")}`} className="text-sm underline-offset-4 hover:underline" target="_blank" rel="noreferrer">WhatsApp</a>
                <a href={`tel:${row.phone}`} className="text-sm underline-offset-4 hover:underline">Call</a>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
