"use client";

import { FormEvent, useEffect, useState } from "react";
import { adminSelectClass, AdminEmpty, AdminPageHeader, AdminPanel, AdminTableCard } from "@/components/admin/admin-page";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type Tenant = { id: number; name: string };
type Plan = { id: number; name: string };
type Subscription = {
  id: number;
  status: string;
  ends_at: string | null;
  tenant?: { name: string };
  plan?: { name: string };
};

export default function SubscriptionsPage() {
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [message, setMessage] = useState("");

  async function load() {
    const [tenantResponse, planResponse, subscriptionResponse] = await Promise.all([
      fetch("/api/admin/tenants"),
      fetch("/api/admin/plans"),
      fetch("/api/admin/subscriptions"),
    ]);
    setTenants((await tenantResponse.json()).data ?? []);
    setPlans((await planResponse.json()).data ?? []);
    setSubscriptions((await subscriptionResponse.json()).data ?? []);
  }

  useEffect(() => {
    load();
  }, []);

  async function activate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/admin/subscriptions/activate", {
      method: "POST",
      body: form,
    });
    setMessage(response.ok ? "Subscription activated." : "Activation failed.");
    await load();
  }

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        title="Subscriptions"
        description="Record a payment and activate an agency plan. Online checkout is not connected yet."
      />
      <AdminPanel>
        <form className="grid gap-3 md:grid-cols-3" onSubmit={activate}>
          <div className="flex flex-col gap-2">
            <Label htmlFor="tenant_id">Agency</Label>
            <select id="tenant_id" name="tenant_id" required className={adminSelectClass}>
              {tenants.map((tenant) => (
                <option key={tenant.id} value={tenant.id}>
                  {tenant.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="plan_id">Plan</Label>
            <select id="plan_id" name="plan_id" required className={adminSelectClass}>
              {plans.map((plan) => (
                <option key={plan.id} value={plan.id}>
                  {plan.name}
                </option>
              ))}
            </select>
          </div>
          <Field name="amount" label="Amount PKR" type="number" />
          <div className="flex flex-col gap-2">
            <Label htmlFor="method">Method</Label>
            <select id="method" name="method" className={adminSelectClass}>
              <option value="bank_transfer">Bank transfer</option>
              <option value="jazzcash">JazzCash</option>
              <option value="easypaisa">Easypaisa</option>
              <option value="cash">Cash</option>
              <option value="other">Other</option>
            </select>
          </div>
          <Field name="reference_no" label="Reference" required={false} />
          <Field name="ends_at" label="Ends on" type="date" />
          <div className="flex flex-col gap-2">
            <Label htmlFor="proof">Payment proof</Label>
            <Input id="proof" name="proof" type="file" accept="image/*" />
          </div>
          <div className="flex items-end">
            <Button type="submit">Activate</Button>
          </div>
        </form>
      </AdminPanel>
      {message ? <p className="text-sm text-muted-foreground">{message}</p> : null}
      <AdminTableCard>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Agency</TableHead>
              <TableHead>Plan</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Ends</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {subscriptions.map((subscription) => (
              <TableRow key={subscription.id}>
                <TableCell className="font-medium">{subscription.tenant?.name}</TableCell>
                <TableCell>{subscription.plan?.name}</TableCell>
                <TableCell>
                  <Badge variant={subscription.status === "active" ? "default" : "secondary"}>{subscription.status}</Badge>
                </TableCell>
                <TableCell>{subscription.ends_at ?? "—"}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {subscriptions.length === 0 ? <AdminEmpty>No subscriptions yet.</AdminEmpty> : null}
      </AdminTableCard>
    </div>
  );
}

function Field({
  name,
  label,
  type = "text",
  required = true,
}: {
  name: string;
  label: string;
  type?: string;
  required?: boolean;
}) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={name}>{label}</Label>
      <Input id={name} name={name} type={type} required={required} />
    </div>
  );
}
