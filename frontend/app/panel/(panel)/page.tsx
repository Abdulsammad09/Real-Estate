"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type Usage = {
  plan: string | null;
  listings_used: number;
  listings_limit: number;
  agents_used: number;
  agents_limit: number;
  tenant_status: string | null;
};

export default function PanelDashboardPage() {
  const [usage, setUsage] = useState<Usage | null>(null);

  useEffect(() => {
    fetch("/api/panel/plan-usage")
      .then((response) => response.json())
      .then(setUsage);
  }, []);

  const cards = [
    ["Plan", usage?.plan ?? "—"],
    ["Listings", usage ? `${usage.listings_used} / ${usage.listings_limit}` : "—"],
    ["Agents", usage ? `${usage.agents_used} / ${usage.agents_limit}` : "—"],
    ["Status", usage?.tenant_status ?? "—"],
  ] as const;

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      <div className="grid gap-4 md:grid-cols-4">
        {cards.map(([label, value]) => (
          <Card key={label}>
            <CardHeader>
              <CardTitle className="text-sm text-muted-foreground">{label}</CardTitle>
            </CardHeader>
            <CardContent className="text-2xl font-semibold">{value}</CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
