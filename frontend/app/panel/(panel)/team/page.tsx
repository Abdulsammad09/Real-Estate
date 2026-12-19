"use client";

import { FormEvent, useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { panelSend } from "@/lib/panel-api";

function statusVariant(status: string): "default" | "secondary" | "outline" {
  if (status === "active") return "default";
  if (status === "invited") return "secondary";
  return "outline";
}

type Agent = {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  status: string;
};

export default function TeamPage() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [forbidden, setForbidden] = useState(false);

  async function load() {
    const meResponse = await fetch("/api/auth/me");
    const mePayload = await meResponse.json();
    const role = mePayload.data?.role ?? mePayload.role;
    if (role && role !== "agency_owner" && role !== "super_admin") {
      setForbidden(true);
      setError("Only the agency main account or super admin can manage child accounts.");
      return;
    }

    const response = await fetch("/api/panel/team");
    const payload = await response.json();
    if (!response.ok) {
      setError(payload.message ?? "Could not load the team.");
      return;
    }
    setAgents(payload.data ?? []);
  }

  useEffect(() => {
    void load();
  }, []);

  async function invite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    const form = new FormData(event.currentTarget);
    const response = await panelSend("team", "POST", {
      name: form.get("name"),
      email: form.get("email"),
      phone: form.get("phone") || null,
    });
    const payload = await response.json();
    if (!response.ok) {
      setError(payload.message ?? Object.values(payload.errors ?? {}).flat().join(" ") ?? "Could not send the invitation.");
      return;
    }
    setMessage("Invitation sent.");
    event.currentTarget.reset();
    await load();
  }

  async function resend(id: number) {
    const response = await panelSend(`team/${id}/resend`, "POST");
    const payload = await response.json();
    if (!response.ok) {
      setError(payload.message ?? "Could not resend the invitation.");
      return;
    }
    setMessage("Invitation resent.");
  }

  async function setStatus(id: number, status: string) {
    const response = await panelSend(`team/${id}/status`, "PATCH", { status });
    const payload = await response.json();
    if (!response.ok) {
      setError(payload.message ?? Object.values(payload.errors ?? {}).flat().join(" ") ?? "Could not update the agent.");
      return;
    }
    await load();
  }

  if (forbidden) {
    return <p className="text-sm text-destructive">{error}</p>;
  }

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Child accounts</h1>
      <p className="text-sm text-muted-foreground">The agency main account invites agents as child accounts.</p>
      <form className="grid gap-4 rounded-xl border bg-background p-4 md:grid-cols-4" onSubmit={invite}>
        <div className="flex flex-col gap-2">
          <Label htmlFor="name">Name</Label>
          <Input id="name" name="name" required />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" name="email" type="email" required />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="phone">Phone</Label>
          <Input id="phone" name="phone" placeholder="03001234567" />
        </div>
        <div className="flex items-end">
          <Button type="submit">Invite agent</Button>
        </div>
      </form>
      {message ? <p className="text-sm">{message}</p> : null}
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Email</TableHead>
            <TableHead>Phone</TableHead>
            <TableHead>Status</TableHead>
            <TableHead></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {agents.length === 0 ? (
            <TableRow>
              <TableCell colSpan={5} className="text-muted-foreground">No agents yet. Invite someone to join this agency.</TableCell>
            </TableRow>
          ) : null}
          {agents.map((agent) => (
            <TableRow key={agent.id}>
              <TableCell>{agent.name}</TableCell>
              <TableCell>{agent.email}</TableCell>
              <TableCell>{agent.phone ?? "—"}</TableCell>
              <TableCell>
                <Badge variant={statusVariant(agent.status)}>{agent.status}</Badge>
              </TableCell>
              <TableCell className="flex flex-wrap gap-2">
                {agent.status === "invited" ? (
                  <Button size="sm" variant="outline" onClick={() => resend(agent.id)}>Resend invite</Button>
                ) : null}
                {agent.status === "active" ? (
                  <Button size="sm" variant="outline" onClick={() => setStatus(agent.id, "inactive")}>Deactivate</Button>
                ) : null}
                {agent.status === "inactive" ? (
                  <Button size="sm" onClick={() => setStatus(agent.id, "active")}>Activate</Button>
                ) : null}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
