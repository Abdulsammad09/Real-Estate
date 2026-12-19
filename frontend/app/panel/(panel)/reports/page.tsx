"use client";

import { useEffect, useState } from "react";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type ReportRow = {
  id: number | null;
  title?: string;
  reference_code?: string;
  status?: string;
  name?: string;
  listings?: number;
  agent?: { id: number; name: string } | null;
  views: number;
  call_clicks: number;
  whatsapp_clicks: number;
  inquiries: number;
};

type Report = {
  totals: {
    listings: number;
    views: number;
    call_clicks: number;
    whatsapp_clicks: number;
    inquiries: number;
  };
  listings: ReportRow[];
  agents: ReportRow[];
};

export default function PanelReportsPage() {
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/panel/reports")
      .then(async (response) => {
        const payload = await response.json();
        if (!response.ok) {
          setError(payload.message ?? "Could not load listing reports.");
          return;
        }
        setReport(payload.data);
      })
      .catch(() => setError("Could not load listing reports."));
  }, []);

  if (error) {
    return <p className="text-sm text-destructive">{error}</p>;
  }

  if (!report) {
    return <p className="text-sm text-muted-foreground">Loading reports...</p>;
  }

  const cards = [
    ["Views", report.totals.views],
    ["Call clicks", report.totals.call_clicks],
    ["WhatsApp clicks", report.totals.whatsapp_clicks],
    ["Inquiries", report.totals.inquiries],
  ] as const;

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-2xl font-semibold">Listing reports</h1>
        <p className="text-sm text-muted-foreground">Views, call clicks, WhatsApp clicks, and inquiries by listing and agent.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(([label, value]) => (
          <Card key={label}>
            <CardHeader>
              <CardDescription>{label}</CardDescription>
              <CardTitle className="text-3xl">{value}</CardTitle>
            </CardHeader>
          </Card>
        ))}
      </div>
      <section className="grid gap-3">
        <h2 className="text-lg font-semibold">By listing</h2>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Listing</TableHead>
              <TableHead>Agent</TableHead>
              <TableHead>Views</TableHead>
              <TableHead>Call</TableHead>
              <TableHead>WhatsApp</TableHead>
              <TableHead>Inquiries</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {report.listings.map((row) => (
              <TableRow key={row.id ?? row.title}>
                <TableCell>
                  <p className="font-medium">{row.title}</p>
                  <p className="text-xs text-muted-foreground">{row.reference_code}</p>
                </TableCell>
                <TableCell>{row.agent?.name ?? "Unassigned"}</TableCell>
                <TableCell>{row.views}</TableCell>
                <TableCell>{row.call_clicks}</TableCell>
                <TableCell>{row.whatsapp_clicks}</TableCell>
                <TableCell>{row.inquiries}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </section>
      <section className="grid gap-3">
        <h2 className="text-lg font-semibold">By agent</h2>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Agent</TableHead>
              <TableHead>Listings</TableHead>
              <TableHead>Views</TableHead>
              <TableHead>Call</TableHead>
              <TableHead>WhatsApp</TableHead>
              <TableHead>Inquiries</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {report.agents.map((row) => (
              <TableRow key={row.id ?? row.name}>
                <TableCell>{row.name}</TableCell>
                <TableCell>{row.listings}</TableCell>
                <TableCell>{row.views}</TableCell>
                <TableCell>{row.call_clicks}</TableCell>
                <TableCell>{row.whatsapp_clicks}</TableCell>
                <TableCell>{row.inquiries}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </section>
    </div>
  );
}
