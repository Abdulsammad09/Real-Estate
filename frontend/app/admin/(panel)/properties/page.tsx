"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
type Property = {
  id: number;
  reference_code: string;
  title: string;
  status: string;
  purpose: string;
  price: number | null;
  tenant?: { name: string };
};

export default function AdminPropertiesPage() {
  const [rows, setRows] = useState<Property[]>([]);
  const [search, setSearch] = useState("");

  async function load(query = search) {
    const response = await fetch(`/api/admin/properties?search=${encodeURIComponent(query)}`);
    const payload = await response.json();
    setRows(payload.data ?? []);
  }

  useEffect(() => {
    load("");
  }, []);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Properties</h1>
        <p className="mt-1 text-sm text-muted-foreground">Search listings across every agency.</p>
      </div>
      <Input
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            load(search);
          }
        }}
        placeholder="Search title or reference"
        className="max-w-sm"
      />
      <div className="overflow-hidden rounded-xl bg-card shadow-sm ring-1 ring-foreground/10">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Agency</TableHead>
            <TableHead>Reference</TableHead>
            <TableHead>Title</TableHead>
            <TableHead>Purpose</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Price</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.id}>
              <TableCell>{row.tenant?.name}</TableCell>
              <TableCell>{row.reference_code}</TableCell>
              <TableCell>{row.title}</TableCell>
              <TableCell>{row.purpose}</TableCell>
              <TableCell><Badge variant="secondary">{row.status}</Badge></TableCell>
              <TableCell>{row.price == null ? "—" : `PKR ${row.price.toLocaleString("en-PK")}`}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      </div>
    </div>
  );
}
