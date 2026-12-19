"use client";

import { useEffect, useState } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type Row = {
  id: number;
  channel: string;
  event: string;
  recipient: string | null;
  body: string;
  status: string;
  created_at: string;
};

export default function NoticesPage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/panel/notices")
      .then(async (response) => {
        const payload = await response.json();
        if (!response.ok) {
          setError(payload.message ?? "Could not load notices.");
          return;
        }
        setRows(payload.data ?? []);
      })
      .catch(() => setError("Could not load notices."));
  }, []);

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-semibold">SMS and WhatsApp notices</h1>
        <p className="mt-1 text-sm text-muted-foreground">WhatsApp uses the official WhatsApp Business API. SMS uses the configured SMS gateway. Until those keys are filled in, notices stay pending.</p>
      </div>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>When</TableHead>
            <TableHead>Channel</TableHead>
            <TableHead>To</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Message</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.id}>
              <TableCell>{new Date(row.created_at).toLocaleString("en-GB")}</TableCell>
              <TableCell className="uppercase">{row.channel}</TableCell>
              <TableCell>{row.recipient ?? "—"}</TableCell>
              <TableCell>{row.status}</TableCell>
              <TableCell>{row.body}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {rows.length === 0 ? <p className="text-sm text-muted-foreground">No notices logged yet. Add the agency phone and WhatsApp number in settings.</p> : null}
    </div>
  );
}
