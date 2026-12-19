"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type Viewing = {
  id: number;
  name: string;
  phone: string;
  status: string;
  preferred_at: string;
  scheduled_at: string | null;
  property?: { title: string; reference_code: string } | null;
  agent?: { name: string } | null;
};

const statuses = ["pending", "confirmed", "rescheduled", "declined"];

export default function PanelViewingsPage() {
  const [rows, setRows] = useState<Viewing[]>([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  async function load() {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (status) params.set("status", status);

    const response = await fetch(`/api/panel/viewing-requests?${params.toString()}`);
    const payload = await response.json();
    if (!response.ok) {
      setError(payload.message ?? "Could not load viewing requests.");
      return;
    }

    setError("");
    setRows(payload.data ?? []);
  }

  useEffect(() => {
    void load();
  }, []);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Viewing requests</h1>
        <p className="text-sm text-muted-foreground">Confirm, reschedule, or decline visit requests from buyers.</p>
      </div>

      <form
        className="flex flex-wrap gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          void load();
        }}
      >
        <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name or phone" className="max-w-xs" />
        <select className="h-9 rounded-lg border border-input bg-transparent px-3 text-sm" value={status} onChange={(event) => setStatus(event.target.value)}>
          <option value="">All statuses</option>
          {statuses.map((item) => (
            <option key={item} value={item}>{item}</option>
          ))}
        </select>
        <Button type="submit">Filter</Button>
      </form>

      {error ? <p className="text-sm text-destructive">{error}</p> : null}

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Buyer</TableHead>
            <TableHead>Listing</TableHead>
            <TableHead>Preferred</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Agent</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.id}>
              <TableCell>
                <Link href={`/panel/viewings/${row.id}`} className="font-medium hover:underline">{row.name}</Link>
                <p className="text-xs text-muted-foreground">{row.phone}</p>
              </TableCell>
              <TableCell>{row.property?.title ?? "—"}</TableCell>
              <TableCell>{new Date(row.preferred_at).toLocaleString("en-PK")}</TableCell>
              <TableCell><Badge variant="secondary">{row.status}</Badge></TableCell>
              <TableCell>{row.agent?.name ?? "—"}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
