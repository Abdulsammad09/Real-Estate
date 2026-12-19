"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type Review = {
  id: number;
  name: string;
  rating: number;
  body: string;
  status: string;
  property?: { title: string; reference_code: string } | null;
};

export default function ReviewsPage() {
  const [rows, setRows] = useState<Review[]>([]);
  const [error, setError] = useState("");

  async function load() {
    const response = await fetch("/api/panel/reviews");
    const payload = await response.json();
    if (!response.ok) {
      setError(payload.message ?? "Could not load reviews.");
      return;
    }
    setRows(payload.data ?? []);
  }

  useEffect(() => {
    void load();
  }, []);

  async function update(id: number, status: "approved" | "rejected") {
    const response = await fetch(`/api/panel/reviews/${id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (!response.ok) {
      const payload = await response.json();
      setError(payload.message ?? "Could not update the review.");
      return;
    }
    await load();
  }

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold">Reviews</h1>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Listing</TableHead>
            <TableHead>Buyer</TableHead>
            <TableHead>Review</TableHead>
            <TableHead>Status</TableHead>
            <TableHead></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.id}>
              <TableCell>{row.property?.reference_code} {row.property?.title}</TableCell>
              <TableCell>{row.name} · {row.rating}/5</TableCell>
              <TableCell>{row.body}</TableCell>
              <TableCell className="capitalize">{row.status}</TableCell>
              <TableCell className="flex gap-2">
                <Button size="sm" onClick={() => update(row.id, "approved")}>Approve</Button>
                <Button size="sm" variant="outline" onClick={() => update(row.id, "rejected")}>Reject</Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {rows.length === 0 ? <p className="text-sm text-muted-foreground">No reviews yet.</p> : null}
    </div>
  );
}
