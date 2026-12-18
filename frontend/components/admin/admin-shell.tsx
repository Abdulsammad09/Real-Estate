"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

const links = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/tenants", label: "Agencies" },
  { href: "/admin/plans", label: "Plans" },
  { href: "/admin/subscriptions", label: "Subscriptions" },
  { href: "/admin/property-types", label: "Property types" },
  { href: "/admin/amenities", label: "Amenities" },
  { href: "/admin/cities", label: "Cities" },
  { href: "/admin/areas", label: "Areas" },
  { href: "/admin/properties", label: "Properties" },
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
    <div className="flex min-h-full bg-muted/30">
      <aside className="flex w-60 flex-col border-r bg-background p-4">
        <p className="mb-6 text-sm font-semibold">Super Admin</p>
        <nav className="flex flex-1 flex-col gap-1">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`rounded-lg px-3 py-2 text-sm ${
                pathname === link.href ? "bg-muted font-medium" : "text-muted-foreground hover:bg-muted"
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
      <main className="flex-1 p-6">{children}</main>
    </div>
  );
}
