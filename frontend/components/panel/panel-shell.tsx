"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  BarChart3,
  Building2,
  CalendarClock,
  ClipboardList,
  CreditCard,
  FileText,
  Inbox,
  Landmark,
  LayoutDashboard,
  LogOut,
  Map,
  MapPinned,
  MessageSquare,
  Settings,
  Sparkles,
  Tags,
  Users,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { agencyHost } from "@/lib/hosts";

const ownerLinks = [
  { href: "/panel", label: "Dashboard", icon: LayoutDashboard },
  { href: "/panel/properties", label: "Properties", icon: Building2 },
  { href: "/panel/leads", label: "Leads", icon: Inbox },
  { href: "/panel/viewings", label: "Viewings", icon: CalendarClock },
  { href: "/panel/reports", label: "Reports", icon: BarChart3 },
  { href: "/panel/commissions", label: "Commissions", icon: Wallet },
  { href: "/panel/reviews", label: "Reviews", icon: MessageSquare },
  { href: "/panel/audit", label: "Audit log", icon: ClipboardList },
  { href: "/panel/notices", label: "Notices", icon: Inbox },
  { href: "/panel/invoices", label: "Invoices", icon: FileText },
  { href: "/panel/team", label: "Team", icon: Users },
  { href: "/panel/pages", label: "Pages", icon: FileText },
  { href: "/panel/blog", label: "Blog", icon: FileText },
  { href: "/panel/settings", label: "Settings", icon: Settings },
];

const agentLinks = [
  { href: "/panel", label: "Dashboard", icon: LayoutDashboard },
  { href: "/panel/properties", label: "My listings", icon: Building2 },
  { href: "/panel/leads", label: "My leads", icon: Inbox },
  { href: "/panel/viewings", label: "Viewings", icon: CalendarClock },
  { href: "/panel/reports", label: "Reports", icon: BarChart3 },
  { href: "/panel/commissions", label: "Commissions", icon: Wallet },
  { href: "/panel/reviews", label: "Reviews", icon: MessageSquare },
];

const adminLinks = [
  { href: "/panel", label: "Dashboard", icon: LayoutDashboard },
  { href: "/panel/agencies", label: "Agencies", icon: Landmark },
  { href: "/panel/plans", label: "Plans", icon: Tags },
  { href: "/panel/subscriptions", label: "Subscriptions", icon: CreditCard },
  { href: "/panel/all-properties", label: "All properties", icon: Building2 },
  { href: "/panel/property-types", label: "Property types", icon: Building2 },
  { href: "/panel/amenities", label: "Amenities", icon: Sparkles },
  { href: "/panel/cities", label: "Cities", icon: Map },
  { href: "/panel/areas", label: "Areas", icon: MapPinned },
  { href: "/panel/properties", label: "Agency properties", icon: Building2 },
  { href: "/panel/leads", label: "Agency leads", icon: Inbox },
  { href: "/panel/viewings", label: "Viewings", icon: CalendarClock },
  { href: "/panel/team", label: "Agency team", icon: Users },
  { href: "/panel/pages", label: "Pages", icon: FileText },
  { href: "/panel/blog", label: "Blog", icon: FileText },
  { href: "/panel/settings", label: "Settings", icon: Settings },
];

type MePayload = {
  data?: { role?: string };
  role?: string;
};

type AgencyOption = {
  id: number;
  name: string;
  subdomain: string;
};

export function PanelShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [role, setRole] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [agencies, setAgencies] = useState<AgencyOption[]>([]);
  const [selectedHost, setSelectedHost] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function boot() {
      const meResponse = await fetch("/api/auth/me");
      if (!meResponse.ok) {
        router.replace("/panel/login");
        return;
      }

      const me = (await meResponse.json()) as MePayload;
      const nextRole = me.data?.role ?? me.role ?? null;
      if (cancelled) {
        return;
      }
      setRole(nextRole);

      if (nextRole === "super_admin") {
        const tenantsResponse = await fetch("/api/admin/tenants");
        if (tenantsResponse.ok) {
          const payload = (await tenantsResponse.json()) as { data?: AgencyOption[] };
          if (!cancelled) {
            setAgencies(payload.data ?? []);
            const saved = window.localStorage.getItem("dar-admin-agency") ?? "";
            if (saved) {
              setSelectedHost(agencyHost(saved));
            }
          }
        }
      }

      const onOnboarding = pathname === "/panel/onboarding" || pathname.startsWith("/panel/onboarding/");
      if (nextRole === "agency_owner" && !onOnboarding) {
        const settingsResponse = await fetch("/api/panel/settings");
        if (settingsResponse.ok) {
          const payload = (await settingsResponse.json()) as { data?: { onboarding_completed_at?: string | null } };
          if (!payload.data?.onboarding_completed_at) {
            router.replace("/panel/onboarding");
            return;
          }
        }
      }

      if (!cancelled) {
        setReady(true);
      }
    }

    void boot();

    return () => {
      cancelled = true;
    };
  }, [pathname, router]);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/panel/login");
    router.refresh();
  }

  async function selectAgency(subdomain: string) {
    const host = subdomain ? agencyHost(subdomain) : "";
    await fetch("/api/auth/agency-context", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ host }),
    });
    setSelectedHost(host);
    if (subdomain) {
      window.localStorage.setItem("dar-admin-agency", subdomain);
    } else {
      window.localStorage.removeItem("dar-admin-agency");
    }
    window.location.reload();
  }

  const links = role === "super_admin" ? adminLinks : role === "agency_owner" ? ownerLinks : agentLinks;
  const current = links.find((link) => pathname === link.href || (link.href !== "/panel" && pathname.startsWith(`${link.href}/`)));
  const roleLabel = role === "super_admin" ? "Super admin" : role === "agency_owner" ? "Agency owner" : role === "agent" ? "Agent" : "Dashboard";

  return (
    <div className="flex min-h-full bg-muted/30">
      <aside className="sticky top-0 flex h-screen w-64 shrink-0 flex-col border-r bg-sidebar">
        <div className="flex items-center gap-3 border-b px-5 py-5">
          <span className="grid size-10 place-items-center rounded-xl bg-primary text-sm font-semibold text-primary-foreground shadow-sm">
            {role === "super_admin" ? "SA" : "A"}
          </span>
          <div>
            <p className="text-sm font-semibold">Shared dashboard</p>
            <p className="text-xs text-muted-foreground">{roleLabel}</p>
          </div>
        </div>
        {role === "super_admin" ? (
          <div className="border-b px-3 py-3">
            <label className="grid gap-1 text-xs font-medium text-muted-foreground">
              Agency
              <select
                className="h-9 rounded-lg border border-input bg-background px-2 text-sm text-foreground"
                value={agencies.find((agency) => selectedHost.startsWith(`${agency.subdomain}.`))?.subdomain ?? ""}
                onChange={(event) => void selectAgency(event.target.value)}
              >
                <option value="">All agencies</option>
                {agencies.map((agency) => (
                  <option key={agency.id} value={agency.subdomain}>
                    {agency.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
        ) : null}
        <nav className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-3 py-4">
          {links.map((link) => {
            const Icon = link.icon;
            const active = pathname === link.href || (link.href !== "/panel" && pathname.startsWith(`${link.href}/`));
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm ${
                  active ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground shadow-sm" : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <Icon className="size-4" />
                {link.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t p-3">
          <Button variant="outline" className="w-full justify-start" onClick={logout}>
            <LogOut className="size-4" />
            Log out
          </Button>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 border-b bg-background/90 px-6 py-4 backdrop-blur sm:px-8">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{roleLabel}</p>
          <p className="text-sm font-semibold">{current?.label ?? "Workspace"}</p>
        </header>
        <main className="flex-1 p-6 sm:p-8">
          {ready ? children : (
            <div className="grid gap-4 md:grid-cols-3">
              <div className="h-28 animate-pulse rounded-xl bg-muted" />
              <div className="h-28 animate-pulse rounded-xl bg-muted" />
              <div className="h-28 animate-pulse rounded-xl bg-muted" />
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
