"use client";

import { LayoutGrid, List } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSiteBase } from "@/components/site/site-path";
import { withSiteBase } from "@/lib/site-path";

export function DarListingToolbar({ total, plots }: { total: number; plots: boolean }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const siteBase = useSiteBase();
  const sort = searchParams.get("sort") ?? "newest";
  const view = searchParams.get("view") === "list" ? "list" : "grid";

  function update(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (!value || (key === "sort" && value === "newest") || (key === "view" && value === "grid")) params.delete(key);
    else params.set(key, value);
    params.delete("page");
    const query = params.toString();
    const path = plots ? "/plots" : "/properties";
    router.push(`${withSiteBase(siteBase, path)}${query ? `?${query}` : ""}`);
  }

  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{plots ? "Plots" : "Properties"}</h1>
        <p className="text-sm text-muted-foreground">{total} listings found</p>
      </div>
      <div className="flex items-center gap-2">
        <select className="h-10 rounded-lg border border-input bg-background px-3 text-sm" value={sort} onChange={(event) => update("sort", event.target.value)} aria-label="Sort">
          <option value="newest">Newest</option>
          <option value="price_asc">Price: low to high</option>
          <option value="price_desc">Price: high to low</option>
        </select>
        <div className="hidden rounded-lg border border-border p-1 sm:flex">
          <button type="button" aria-label="Grid view" onClick={() => update("view", "grid")} className={`rounded-md p-2 ${view === "grid" ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}>
            <LayoutGrid className="size-4" />
          </button>
          <button type="button" aria-label="List view" onClick={() => update("view", "list")} className={`rounded-md p-2 ${view === "list" ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}>
            <List className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
