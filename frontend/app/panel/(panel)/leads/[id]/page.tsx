"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { panelSend } from "@/lib/panel-api";

type Note = {
  id: number;
  note: string;
  created_at: string;
  user?: { name: string } | null;
};

type Lead = {
  id: number;
  name: string;
  phone: string;
  email: string | null;
  message: string | null;
  source: string;
  status: string;
  agent_id: number | null;
  property?: { title: string; reference_code: string } | null;
  agent?: { id: number; name: string } | null;
  notes?: Note[];
};

type Agent = { id: number; name: string; role: string };

const statuses = ["new", "contacted", "interested", "visit_scheduled", "closed_won", "closed_lost"];

export default function PanelLeadDetailPage() {
  const params = useParams<{ id: string }>();
  const [lead, setLead] = useState<Lead | null>(null);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [role, setRole] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function load() {
    const [meResponse, leadResponse] = await Promise.all([
      fetch("/api/auth/me"),
      fetch(`/api/panel/leads/${params.id}`),
    ]);
    const mePayload = await meResponse.json();
    const leadPayload = await leadResponse.json();
    const nextRole = mePayload.data?.role ?? mePayload.role ?? null;

    setRole(nextRole);

    if (nextRole === "agency_owner") {
      const agentsResponse = await fetch("/api/panel/agents");
      const agentsPayload = await agentsResponse.json();
      setAgents(agentsPayload.data ?? []);
    } else {
      setAgents([]);
    }

    if (!leadResponse.ok) {
      setError(leadPayload.message ?? "Could not load this lead.");
      return;
    }

    setLead(leadPayload.data);
  }

  useEffect(() => {
    void load();
  }, [params.id]);

  async function updateStatus(status: string) {
    const response = await panelSend(`leads/${params.id}/status`, "PATCH", { status });
    const payload = await response.json();
    if (!response.ok) {
      setError(payload.message ?? "Could not update status.");
      return;
    }
    setError("");
    setLead(payload.data);
  }

  async function assign(agentId: string) {
    const response = await panelSend(`leads/${params.id}/assign`, "PATCH", { agent_id: Number(agentId) });
    const payload = await response.json();
    if (!response.ok) {
      setError(payload.message ?? "Could not assign this lead.");
      return;
    }
    setError("");
    setLead(payload.data);
  }

  async function addNote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const response = await panelSend(`leads/${params.id}/notes`, "POST", { note: form.get("note") });
    const payload = await response.json();
    if (!response.ok) {
      setError(payload.message ?? Object.values(payload.errors ?? {}).flat().join(" ") ?? "Could not save the note.");
      return;
    }
    setMessage("Note added.");
    formElement.reset();
    await load();
  }

  if (!lead) {
    return <p className="text-sm text-muted-foreground">{error || "Loading lead..."}</p>;
  }

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <Link href="/panel/leads" className="text-sm text-muted-foreground underline-offset-4 hover:underline">Back to leads</Link>
          <h1 className="text-2xl font-semibold">{lead.name}</h1>
        </div>
        <Badge>{lead.status.replaceAll("_", " ")}</Badge>
      </div>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      {message ? <p className="text-sm text-muted-foreground">{message}</p> : null}
      <div className="grid gap-3 rounded-xl border bg-background p-4 sm:grid-cols-2">
        <p><span className="text-muted-foreground">Phone:</span> {lead.phone}</p>
        <p><span className="text-muted-foreground">Email:</span> {lead.email ?? "—"}</p>
        <p><span className="text-muted-foreground">Source:</span> {lead.source.replaceAll("_", " ")}</p>
        <p><span className="text-muted-foreground">Property:</span> {lead.property ? `${lead.property.title} (${lead.property.reference_code})` : "General inquiry"}</p>
        <p className="sm:col-span-2"><span className="text-muted-foreground">Message:</span> {lead.message ?? "—"}</p>
        <div className="flex gap-3 sm:col-span-2">
          <a href={`https://wa.me/${lead.phone.replace("+", "")}`} target="_blank" rel="noreferrer" className="inline-flex h-8 items-center rounded-lg bg-primary px-3 text-sm text-primary-foreground">WhatsApp</a>
          <a href={`tel:${lead.phone}`} className="inline-flex h-8 items-center rounded-lg border px-3 text-sm">Call</a>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="status">Status</Label>
          <select id="status" className="h-9 rounded-lg border border-input bg-transparent px-3 text-sm" value={lead.status} onChange={(event) => updateStatus(event.target.value)}>
            {statuses.map((item) => (
              <option key={item} value={item}>{item.replaceAll("_", " ")}</option>
            ))}
          </select>
        </div>
        {role === "agency_owner" ? (
          <div className="flex flex-col gap-2">
            <Label htmlFor="agent">Assigned to</Label>
            <select id="agent" className="h-9 rounded-lg border border-input bg-transparent px-3 text-sm" value={lead.agent_id ?? ""} onChange={(event) => assign(event.target.value)}>
              {agents.map((agent) => (
                <option key={agent.id} value={agent.id}>{agent.name}</option>
              ))}
            </select>
          </div>
        ) : null}
      </div>
      <form className="flex flex-col gap-3" onSubmit={addNote}>
        <Label htmlFor="note">Add a note</Label>
        <Textarea id="note" name="note" required />
        <Button type="submit" className="w-fit">Save note</Button>
      </form>
      <div className="flex flex-col gap-3">
        <h2 className="text-lg font-medium">Notes</h2>
        {(lead.notes ?? []).length === 0 ? <p className="text-sm text-muted-foreground">No notes yet.</p> : null}
        {(lead.notes ?? []).map((note) => (
          <div key={note.id} className="rounded-xl border bg-background p-4">
            <p className="text-sm">{note.note}</p>
            <p className="mt-2 text-xs text-muted-foreground">{note.user?.name ?? "Team"} · {new Date(note.created_at).toLocaleString()}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
