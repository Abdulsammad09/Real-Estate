"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

const ownerLinks = [
  { href: "/panel", label: "Dashboard" },
  { href: "/panel/properties", label: "Properties" },
  { href: "/panel/leads", label: "Leads" },
  { href: "/panel/team", label: "Team" },
  { href: "/panel/settings", label: "Settings" },
];

const agentLinks = [
  { href: "/panel", label: "Dashboard" },
  { href: "/panel/properties", label: "Properties" },
  { href: "/panel/leads", label: "Leads" },
];

type MePayload = {
  data?: { role?: string };
  role?: string;
};

export function PanelShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [role, setRole] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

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

  const links = role === "agency_owner" ? ownerLinks : agentLinks;

  return (
    <div className="flex min-h-full bg-muted/30">
      <aside className="flex w-60 flex-col border-r bg-background p-4">
        <p className="mb-6 text-sm font-semibold">Agency panel</p>
        <nav className="flex flex-1 flex-col gap-1">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`rounded-lg px-3 py-2 text-sm ${
                pathname === link.href || pathname.startsWith(`${link.href}/`) ? "bg-muted font-medium" : "text-muted-foreground hover:bg-muted"
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <Button variant="outline" onClick={logout}>
          Log out
        </Button>
      </aside>
      <main className="flex-1 p-6">
        {ready ? children : <p className="text-sm text-muted-foreground">Loading panel...</p>}
      </main>
    </div>
  );
}
