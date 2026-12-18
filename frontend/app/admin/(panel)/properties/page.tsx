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
      <h1 className="text-2xl font-semibold">Properties</h1>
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
              <TableCell><Badge>{row.status}</Badge></TableCell>
              <TableCell>{row.price ?? "—"}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
