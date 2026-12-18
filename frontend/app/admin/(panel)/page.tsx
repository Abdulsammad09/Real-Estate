"use client";

import { useEffect, useState } from "react";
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

  useEffect(() => {
    fetch("/api/admin/dashboard")
      .then((response) => response.json())
      .then(setData);
  }, []);

  const cards = [
    ["Agencies", data?.tenants],
    ["Pending", data?.pending_tenants],
    ["Active", data?.active_tenants],
    ["Subscriptions", data?.active_subscriptions],
    ["Payments this month", data?.payments_this_month],
  ] as const;

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      <div className="grid gap-4 md:grid-cols-3">
        {cards.map(([label, value]) => (
          <Card key={label}>
            <CardHeader>
              <CardTitle className="text-sm text-muted-foreground">{label}</CardTitle>
            </CardHeader>
            <CardContent className="text-2xl font-semibold">{value ?? "—"}</CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
