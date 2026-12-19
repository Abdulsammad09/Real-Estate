"use client";

import { useEffect, useState } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatPkr } from "@/lib/format";

type Row = {
  id: number;
  title: string;
  reference_code: string;
  status: string;
  price: number | null;
  commission_amount: number | null;
  commission_note: string | null;
  agent?: { name: string } | null;
};

export default function CommissionsPage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/panel/commissions")
      .then(async (response) => {
        const payload = await response.json();
        if (!response.ok) {
          setError(payload.message ?? "Could not load commissions.");
          return;
        }
        setRows(payload.data ?? []);
        setTotal(payload.total_commission ?? 0);
      })
      .catch(() => setError("Could not load commissions."));
  }, []);

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-semibold">Commissions</h1>
        <p className="mt-1 text-sm text-muted-foreground">Sold and rented listings. Total recorded: {formatPkr(total)}</p>
      </div>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Listing</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Agent</TableHead>
            <TableHead>Commission</TableHead>
            <TableHead>Note</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.id}>
              <TableCell>{row.reference_code} {row.title}</TableCell>
              <TableCell className="capitalize">{row.status}</TableCell>
              <TableCell>{row.agent?.name ?? "—"}</TableCell>
              <TableCell>{row.commission_amount == null ? "—" : formatPkr(row.commission_amount)}</TableCell>
              <TableCell>{row.commission_note ?? "—"}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {rows.length === 0 ? <p className="text-sm text-muted-foreground">No sold or rented listings yet.</p> : null}
    </div>
  );
}
