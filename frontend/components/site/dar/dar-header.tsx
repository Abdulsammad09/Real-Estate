"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu, Moon, Sun } from "lucide-react";
import { SiteLink } from "@/components/site/site-path";
import { useDarTheme } from "@/components/site/dar/dar-site";

const links = [
  { href: "/properties?purpose=sale", label: "Buy" },
  { href: "/properties?purpose=rent", label: "Rent" },
  { href: "/plots", label: "Plots" },
  { href: "/contact", label: "Sell" },
  { href: "/#calculator", label: "Calculator" },
];

export function DarHeader() {
  const [open, setOpen] = useState(false);
  const { theme, toggleTheme } = useDarTheme();
  const dark = theme === "dark";

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <SiteLink href="/" className="flex items-center gap-2">
          <span className="grid size-9 place-items-center rounded-xl bg-primary text-sm font-semibold text-primary-foreground">
            D
          </span>
          <span className="text-lg font-semibold tracking-tight text-foreground">Dar Estates</span>
        </SiteLink>

        <nav className="hidden items-center gap-6 text-sm font-medium text-foreground/80 md:flex">
          {links.map((link) => (
            <SiteLink key={link.href} href={link.href} className="transition-colors hover:text-primary">
              {link.label}
            </SiteLink>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <button
            type="button"
            role="switch"
            aria-checked={dark}
            aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
            onClick={toggleTheme}
            className="inline-flex h-9 items-center gap-2 rounded-full border border-border bg-card px-2 text-foreground"
          >
            <Sun className={`size-4 ${dark ? "text-muted-foreground" : "text-gold"}`} />
            <span className={`relative h-5 w-9 rounded-full transition-colors ${dark ? "bg-primary" : "bg-muted-foreground/40"}`}>
              <span className={`absolute top-0.5 size-4 rounded-full bg-white shadow-sm transition-transform ${dark ? "translate-x-4" : "translate-x-0.5"}`} />
            </span>
            <Moon className={`size-4 ${dark ? "text-gold" : "text-muted-foreground"}`} />
          </button>
          <Link href="/panel/login" className="rounded-lg px-2.5 py-2 text-sm font-medium hover:bg-muted">
            Log in
          </Link>
          <SiteLink href="/contact" className="inline-flex h-10 items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/80">
            List your property
          </SiteLink>
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <button type="button" aria-label="Open menu" onClick={() => setOpen((value) => !value)} className="grid size-9 place-items-center rounded-lg border border-border">
            <Menu className="size-4" />
          </button>
        </div>
      </div>
      {open ? (
        <nav className="flex flex-col gap-1 border-t border-border px-4 py-3 md:hidden">
          {links.map((link) => (
            <SiteLink key={link.href} href={link.href} onClick={() => setOpen(false)} className="rounded-lg px-2 py-2 text-sm font-medium hover:bg-muted">
              {link.label}
            </SiteLink>
          ))}
          <Link href="/panel/login" className="rounded-lg px-2 py-2 text-sm font-medium hover:bg-muted">
            Log in
          </Link>
          <SiteLink href="/contact" onClick={() => setOpen(false)} className="mt-2 inline-flex h-10 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground">
            List your property
          </SiteLink>
        </nav>
      ) : null}
    </header>
  );
}
