"use client";

import { useEffect, useState } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatPkr } from "@/lib/format";

type Invoice = {
  id: number;
  number: string;
  amount: number;
  status: string;
  issued_at: string;
  plan: string | null;
  method: string | null;
  reference_no: string | null;
};

export default function InvoicesPage() {
  const [rows, setRows] = useState<Invoice[]>([]);
  const [error, setError] = useState("");
  const [open, setOpen] = useState<Invoice | null>(null);

  useEffect(() => {
    fetch("/api/panel/invoices")
      .then(async (response) => {
        const payload = await response.json();
        if (!response.ok) {
          setError(payload.message ?? "Could not load invoices.");
          return;
        }
        setRows(payload.data ?? []);
      })
      .catch(() => setError("Could not load invoices."));
  }, []);

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-semibold">Billing invoices</h1>
        <p className="mt-1 text-sm text-muted-foreground">A receipt is issued when a subscription payment is recorded. Online payment is not used.</p>
      </div>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Invoice</TableHead>
            <TableHead>Plan</TableHead>
            <TableHead>Amount</TableHead>
            <TableHead>Issued</TableHead>
            <TableHead></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.id}>
              <TableCell>{row.number}</TableCell>
              <TableCell>{row.plan ?? "—"}</TableCell>
              <TableCell>{formatPkr(row.amount)}</TableCell>
              <TableCell>{new Date(row.issued_at).toLocaleDateString("en-GB")}</TableCell>
              <TableCell>
                <button type="button" className="text-sm underline" onClick={() => setOpen(row)}>View</button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {rows.length === 0 ? <p className="text-sm text-muted-foreground">No invoices yet. An invoice appears after a recorded subscription payment.</p> : null}
      {open ? (
        <div className="rounded-xl border bg-background p-5">
          <h2 className="text-lg font-semibold">{open.number}</h2>
          <p className="mt-2 text-sm">Plan: {open.plan ?? "—"}</p>
          <p className="text-sm">Amount: {formatPkr(open.amount)}</p>
          <p className="text-sm">Method: {open.method ?? "—"}</p>
          <p className="text-sm">Reference: {open.reference_no ?? "—"}</p>
          <p className="text-sm">Status: {open.status}</p>
        </div>
      ) : null}
    </div>
  );
}
