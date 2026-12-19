"use client";

import { FormEvent, useEffect, useState } from "react";
import { AdminEmpty, AdminPageHeader, AdminPanel, AdminTableCard } from "@/components/admin/admin-page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type Plan = {
  id: number;
  name: string;
  slug: string;
  price_monthly: number;
  max_listings: number;
  max_agents: number;
};

export default function PlansPage() {
  const [plans, setPlans] = useState<Plan[]>([]);

  async function load() {
    const response = await fetch("/api/admin/plans");
    const payload = await response.json();
    setPlans(payload.data ?? []);
  }

  useEffect(() => {
    load();
  }, []);

  async function createPlan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    await fetch("/api/admin/plans", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: form.get("name"),
        slug: form.get("slug"),
        price_monthly: Number(form.get("price_monthly")),
        price_yearly: Number(form.get("price_yearly")),
        max_listings: Number(form.get("max_listings")),
        max_agents: Number(form.get("max_agents")),
        max_images_per_listing: Number(form.get("max_images_per_listing")),
        custom_domain_allowed: form.get("custom_domain_allowed") === "on",
      }),
    });
    formElement.reset();
    await load();
  }

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader title="Plans" description="Set listing, agent, and image limits for each subscription plan." />
      <AdminPanel>
        <form className="grid gap-3 md:grid-cols-3" onSubmit={createPlan}>
          <Field name="name" label="Name" />
          <Field name="slug" label="Slug" />
          <Field name="price_monthly" label="Monthly PKR" type="number" />
          <Field name="price_yearly" label="Yearly PKR" type="number" />
          <Field name="max_listings" label="Max listings" type="number" />
          <Field name="max_agents" label="Max agents" type="number" />
          <Field name="max_images_per_listing" label="Images per listing" type="number" />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="custom_domain_allowed" className="size-4" />
            Custom domain allowed
          </label>
          <div className="flex items-end">
            <Button type="submit">Create plan</Button>
          </div>
        </form>
      </AdminPanel>
      <AdminTableCard>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Monthly</TableHead>
              <TableHead>Listings</TableHead>
              <TableHead>Agents</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {plans.map((plan) => (
              <TableRow key={plan.id}>
                <TableCell className="font-medium">{plan.name}</TableCell>
                <TableCell>{plan.price_monthly}</TableCell>
                <TableCell>{plan.max_listings}</TableCell>
                <TableCell>{plan.max_agents}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {plans.length === 0 ? <AdminEmpty>No plans yet.</AdminEmpty> : null}
      </AdminTableCard>
    </div>
  );
}

function Field({ name, label, type = "text" }: { name: string; label: string; type?: string }) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={name}>{label}</Label>
      <Input id={name} name={name} type={type} required />
    </div>
  );
}
