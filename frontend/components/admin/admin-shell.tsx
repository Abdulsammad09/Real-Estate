"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Building2,
  CreditCard,
  Landmark,
  LayoutDashboard,
  LogOut,
  MapPinned,
  Map,
  Sparkles,
  Tags,
} from "lucide-react";
import { AdminThemeToggle } from "@/components/admin/admin-theme";
import { Button } from "@/components/ui/button";

const groups = [
  {
    label: "Overview",
    links: [{ href: "/admin", label: "Dashboard", icon: LayoutDashboard }],
  },
  {
    label: "Agencies",
    links: [
      { href: "/admin/tenants", label: "Agencies", icon: Landmark },
      { href: "/admin/plans", label: "Plans", icon: Tags },
      { href: "/admin/subscriptions", label: "Subscriptions", icon: CreditCard },
    ],
  },
  {
    label: "Catalogue",
    links: [
      { href: "/admin/property-types", label: "Property types", icon: Building2 },
      { href: "/admin/amenities", label: "Amenities", icon: Sparkles },
      { href: "/admin/cities", label: "Cities", icon: Map },
      { href: "/admin/areas", label: "Areas", icon: MapPinned },
      { href: "/admin/properties", label: "Properties", icon: Building2 },
    ],
  },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <div className="flex min-h-screen bg-muted/30">
      <aside className="sticky top-0 flex h-screen w-64 shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground">
        <div className="flex items-center gap-3 border-b border-sidebar-border px-5 py-5">
          <span className="grid size-10 place-items-center rounded-xl bg-primary text-sm font-semibold text-primary-foreground shadow-sm">
            SA
          </span>
          <div>
            <p className="text-sm font-semibold">Super admin</p>
            <p className="text-xs text-muted-foreground">Platform control</p>
          </div>
        </div>
        <nav className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-3 py-4">
          {groups.map((group) => (
            <div key={group.label}>
              <p className="mb-1 px-3 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{group.label}</p>
              <div className="flex flex-col gap-1">
                {group.links.map((link) => {
                  const Icon = link.icon;
                  const active = pathname === link.href || (link.href !== "/admin" && pathname.startsWith(`${link.href}/`));
                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm ${
                        active ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"
                      }`}
                    >
                      <Icon className="size-4" />
                      {link.label}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
        <div className="border-t p-3">
          <Button variant="outline" className="w-full justify-start" onClick={logout}>
            <LogOut className="size-4" />
            Log out
          </Button>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b bg-background/90 px-6 py-4 backdrop-blur">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Real Estate SaaS</p>
            <p className="text-sm font-semibold">Administration</p>
          </div>
          <AdminThemeToggle />
        </header>
        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
