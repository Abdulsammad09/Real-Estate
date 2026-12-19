"use client";

import { useEffect, useState } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type Row = {
  id: number;
  action: string;
  summary: string;
  created_at: string;
  user?: { name: string } | null;
};

export default function AuditPage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/panel/audit-logs")
      .then(async (response) => {
        const payload = await response.json();
        if (!response.ok) {
          setError(payload.message ?? "Could not load the audit log.");
          return;
        }
        setRows(payload.data ?? []);
      })
      .catch(() => setError("Could not load the audit log."));
  }, []);

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold">Audit log</h1>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>When</TableHead>
            <TableHead>Who</TableHead>
            <TableHead>Action</TableHead>
            <TableHead>Summary</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.id}>
              <TableCell>{new Date(row.created_at).toLocaleString("en-GB")}</TableCell>
              <TableCell>{row.user?.name ?? "System"}</TableCell>
              <TableCell>{row.action}</TableCell>
              <TableCell>{row.summary}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {rows.length === 0 ? <p className="text-sm text-muted-foreground">No audit entries yet.</p> : null}
    </div>
  );
}
