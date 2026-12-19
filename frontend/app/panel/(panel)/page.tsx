"use client";

import { useEffect, useState } from "react";
import AdminDashboardPage from "@/app/admin/(panel)/page";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type Usage = {
  plan: string | null;
  listings_used: number;
  listings_limit: number;
  agents_used: number;
  agents_limit: number;
  tenant_status: string | null;
  subscription_ends_at?: string | null;
};

type Listings = {
  total: number;
  draft: number;
  published: number;
  sold: number;
  rented: number;
  archived: number;
};

type Dashboard = {
  listings: Listings;
  new_leads: number;
  leads: {
    today: number;
    last_7_days: number;
    last_30_days: number;
  };
  plan_usage: Usage;
  subscription_ends_at: string | null;
};

export default function PanelDashboardPage() {
  const [stats, setStats] = useState<Dashboard | null>(null);
  const [superAdmin, setSuperAdmin] = useState<boolean | null>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((response) => response.json())
      .then((payload: { data?: { role?: string }; role?: string }) => {
        const isAdmin = (payload.data?.role ?? payload.role) === "super_admin";
        setSuperAdmin(isAdmin);
        if (!isAdmin) {
          return fetch("/api/panel/dashboard")
            .then((response) => response.json())
            .then((dashboard) => setStats(dashboard.data ?? dashboard));
        }
      });
  }, []);

  if (superAdmin === null) {
    return <p className="text-sm text-muted-foreground">Loading dashboard…</p>;
  }

  if (superAdmin) {
    return <AdminDashboardPage />;
  }

  const listingCards = [
    ["Total listings", stats?.listings.total],
    ["Draft", stats?.listings.draft],
    ["Published", stats?.listings.published],
    ["Sold", stats?.listings.sold],
    ["Rented", stats?.listings.rented],
    ["Archived", stats?.listings.archived],
  ] as const;

  const leadCards = [
    ["New leads", stats?.new_leads],
    ["Leads today", stats?.leads.today],
    ["Leads (7 days)", stats?.leads.last_7_days],
    ["Leads (30 days)", stats?.leads.last_30_days],
  ] as const;

  const usage = stats?.plan_usage;
  const planCards = [
    ["Plan", usage?.plan ?? "—"],
    ["Listings", usage ? `${usage.listings_used} / ${usage.listings_limit}` : "—"],
    ["Agents", usage ? `${usage.agents_used} / ${usage.agents_limit}` : "—"],
    ["Status", usage?.tenant_status ?? "—"],
    ["Subscription ends", formatDate(stats?.subscription_ends_at ?? usage?.subscription_ends_at)],
  ] as const;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="mt-1 text-sm text-muted-foreground">Listings, leads, and plan usage for this agency.</p>
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Listings</h2>
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
          {listingCards.map(([label, value]) => (
            <StatCard key={label} label={label} value={value} />
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Leads</h2>
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-4">
          {leadCards.map(([label, value]) => (
            <StatCard key={label} label={label} value={value} />
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Plan usage</h2>
        <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-5">
          {planCards.map(([label, value]) => (
            <StatCard key={label} label={label} value={value} />
          ))}
        </div>
      </section>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string | number | null | undefined }) {
  return (
    <Card>
      <CardHeader>
        <CardDescription>{label}</CardDescription>
        <CardTitle className="text-2xl font-semibold tracking-tight">{value ?? "—"}</CardTitle>
      </CardHeader>
    </Card>
  );
}

function formatDate(value: string | null | undefined): string {
  if (!value) {
    return "—";
  }

  return new Date(value).toLocaleDateString("en-PK", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
