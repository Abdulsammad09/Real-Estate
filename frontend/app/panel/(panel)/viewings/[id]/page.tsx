"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { panelSend } from "@/lib/panel-api";

type Viewing = {
  id: number;
  name: string;
  phone: string;
  email: string | null;
  message: string | null;
  status: string;
  preferred_at: string;
  scheduled_at: string | null;
  agency_note: string | null;
  property?: { title: string; reference_code: string } | null;
  agent?: { name: string } | null;
};

export default function PanelViewingDetailPage() {
  const params = useParams<{ id: string }>();
  const [viewing, setViewing] = useState<Viewing | null>(null);
  const [scheduledAt, setScheduledAt] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  async function load() {
    const response = await fetch(`/api/panel/viewing-requests/${params.id}`);
    const payload = await response.json();
    if (!response.ok) {
      setError(payload.message ?? "Could not load the viewing request.");
      return;
    }
    setViewing(payload.data);
    setNote(payload.data.agency_note ?? "");
  }

  useEffect(() => {
    void load();
  }, [params.id]);

  async function update(status: "confirmed" | "rescheduled" | "declined") {
    setError("");
    const response = await panelSend(`viewing-requests/${params.id}/status`, "PATCH", {
      status,
      scheduled_at: scheduledAt || null,
      agency_note: note || null,
    });
    const payload = await response.json();
    if (!response.ok) {
      const firstError = payload.errors ? Object.values(payload.errors as Record<string, string[]>)[0]?.[0] : null;
      setError(firstError ?? payload.message ?? "Could not update the viewing request.");
      return;
    }
    setViewing(payload.data);
  }

  if (!viewing) {
    return <p className="text-sm text-muted-foreground">{error || "Loading viewing request..."}</p>;
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Link href="/panel/viewings" className="text-sm text-muted-foreground hover:underline">Back to viewing requests</Link>
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">{viewing.name}</h1>
        <Badge variant="secondary">{viewing.status}</Badge>
      </div>
      <p className="text-sm">{viewing.phone}{viewing.email ? ` · ${viewing.email}` : ""}</p>
      <p className="text-sm text-muted-foreground">{viewing.property?.title ?? "Listing"} · {viewing.agent?.name ?? "Unassigned"}</p>
      <p className="text-sm">Preferred: {new Date(viewing.preferred_at).toLocaleString("en-PK")}</p>
      {viewing.scheduled_at ? <p className="text-sm">Scheduled: {new Date(viewing.scheduled_at).toLocaleString("en-PK")}</p> : null}
      {viewing.message ? <p className="text-sm">{viewing.message}</p> : null}

      <form className="space-y-3" onSubmit={(event: FormEvent) => event.preventDefault()}>
        <div>
          <Label htmlFor="scheduled-at">Visit time</Label>
          <input
            id="scheduled-at"
            type="datetime-local"
            value={scheduledAt}
            onChange={(event) => setScheduledAt(event.target.value)}
            className="mt-1 h-9 w-full rounded-lg border border-input bg-transparent px-3 text-sm"
          />
        </div>
        <div>
          <Label htmlFor="agency-note">Agency note</Label>
          <Textarea id="agency-note" className="mt-1" value={note} onChange={(event) => setNote(event.target.value)} />
        </div>
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
        <div className="flex flex-wrap gap-2">
          <Button type="button" onClick={() => void update("confirmed")}>Confirm</Button>
          <Button type="button" variant="outline" onClick={() => void update("rescheduled")}>Reschedule</Button>
          <Button type="button" variant="destructive" onClick={() => void update("declined")}>Decline</Button>
        </div>
      </form>
    </div>
  );
}
