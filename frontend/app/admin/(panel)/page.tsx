"use client";

import { useEffect, useState } from "react";
import { Building2, CreditCard, Landmark, PauseCircle, Wallet } from "lucide-react";
import { AdminPageHeader } from "@/components/admin/admin-page";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type Dashboard = {
  tenants: number;
  pending_tenants: number;
  active_tenants: number;
  active_subscriptions: number;
  payments_this_month: number;
};

export default function AdminDashboardPage() {
  const [data, setData] = useState<Dashboard | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/admin/dashboard")
      .then(async (response) => {
        const payload = await response.json();
        if (!response.ok) {
          throw new Error(payload.message ?? "Could not load the dashboard.");
        }
        setData(payload);
      })
      .catch((reason: Error) => setError(reason.message));
  }, []);

  const cards = [
    ["Agencies", data?.tenants, Landmark],
    ["Pending", data?.pending_tenants, PauseCircle],
    ["Active", data?.active_tenants, Building2],
    ["Subscriptions", data?.active_subscriptions, CreditCard],
    ["Payments this month", data?.payments_this_month, Wallet],
  ] as const;

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        title="Dashboard"
        description="Agency accounts, subscriptions, and payments across the platform."
      />
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {cards.map(([label, value, Icon]) => (
          <Card key={label} className="shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle>
              <span className="grid size-8 place-items-center rounded-lg bg-muted text-muted-foreground">
                <Icon className="size-4" />
              </span>
            </CardHeader>
            <CardContent className="text-3xl font-semibold tracking-tight">{value ?? "—"}</CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
