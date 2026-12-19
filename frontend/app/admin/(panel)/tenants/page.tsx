"use client";

import { FormEvent, useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type Tenant = {
  id: number;
  name: string;
  subdomain: string;
  status: string;
  email: string | null;
};

export default function TenantsPage() {
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [search, setSearch] = useState("");

  async function load(query = search) {
    const response = await fetch(`/api/admin/tenants?search=${encodeURIComponent(query)}`);
    const payload = await response.json();
    setTenants(payload.data ?? []);
  }

  useEffect(() => {
    load("");
  }, []);

  async function createTenant(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    await fetch("/api/admin/tenants", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: form.get("name"),
        slug: form.get("subdomain"),
        subdomain: form.get("subdomain"),
        email: form.get("email"),
        owner_name: form.get("owner_name"),
        owner_email: form.get("owner_email"),
        owner_password: form.get("owner_password"),
      }),
    });
    formElement.reset();
    await load();
  }

  async function setStatus(id: number, status: string) {
    await fetch(`/api/admin/tenants/${id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    await load();
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Agencies</h1>
        <p className="mt-1 text-sm text-muted-foreground">Create an agency website and change its status.</p>
      </div>
      <form className="grid gap-3 rounded-xl bg-card p-5 shadow-sm ring-1 ring-foreground/10 md:grid-cols-3" onSubmit={createTenant}>
        <div className="flex flex-col gap-2">
          <Label htmlFor="name">Name</Label>
          <Input id="name" name="name" required />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="subdomain">Subdomain</Label>
          <Input id="subdomain" name="subdomain" required />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" name="email" type="email" />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="owner_name">Main account name</Label>
          <Input id="owner_name" name="owner_name" required />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="owner_email">Main account email</Label>
          <Input id="owner_email" name="owner_email" type="email" required />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="owner_password">Main account password</Label>
          <Input id="owner_password" name="owner_password" type="password" required minLength={8} />
        </div>
        <div className="flex items-end">
          <Button type="submit">Add agency</Button>
        </div>
      </form>
      <div className="flex gap-2">
        <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search agencies" />
        <Button variant="outline" onClick={() => load()}>
          Search
        </Button>
      </div>
      <div className="overflow-hidden rounded-xl bg-card shadow-sm ring-1 ring-foreground/10">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Subdomain</TableHead>
            <TableHead>Status</TableHead>
            <TableHead></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {tenants.map((tenant) => (
            <TableRow key={tenant.id}>
              <TableCell className="font-medium">{tenant.name}</TableCell>
              <TableCell>{tenant.subdomain}</TableCell>
              <TableCell>
                <Badge variant={tenant.status === "active" ? "default" : tenant.status === "suspended" ? "destructive" : "secondary"}>
                  {tenant.status}
                </Badge>
              </TableCell>
              <TableCell className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => setStatus(tenant.id, "suspended")}>
                  Suspend
                </Button>
                <Button size="sm" variant="outline" onClick={() => setStatus(tenant.id, "active")}>
                  Activate
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      </div>
    </div>
  );
}
