"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatArea, formatPkr } from "@/lib/format";
import { panelSend } from "@/lib/panel-api";

type PropertyImage = {
  is_cover: boolean;
  url?: string | null;
  medium_url?: string | null;
  thumb_url?: string | null;
};

type Property = {
  id: number;
  reference_code: string;
  title: string;
  slug: string;
  purpose: string;
  status: string;
  price: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  area_value: number | string | null;
  area_unit: string | null;
  is_featured: boolean;
  city: { name: string } | null;
  area: { name: string } | null;
  images?: PropertyImage[];
};

function coverOf(property: Property) {
  const images = property.images ?? [];
  const cover = images.find((image) => image.is_cover) ?? images[0];
  return cover?.medium_url || cover?.url || cover?.thumb_url || null;
}

export default function PanelPropertiesPage() {
  const [rows, setRows] = useState<Property[]>([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  async function load() {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (status) params.set("status", status);
    const response = await fetch(`/api/panel/properties?${params.toString()}`);
    const payload = await response.json();
    if (!response.ok) {
      setError(payload.message ?? "Could not load properties.");
      return;
    }
    setRows(payload.data ?? []);
  }

  useEffect(() => {
    load();
  }, []);

  async function changeStatus(id: number, next: string) {
    const response = await panelSend(`properties/${id}/status`, "PATCH", { status: next });
    const payload = await response.json();
    if (!response.ok) {
      setError(payload.message ?? "Could not update status.");
      return;
    }
    setError("");
    await load();
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Listings</h1>
          <p className="text-sm text-muted-foreground">Add a property, publish it, then mark a sale as sold or a rental as rented.</p>
        </div>
        <Link href="/panel/properties/new" className="inline-flex h-9 items-center rounded-lg bg-primary px-4 text-sm text-primary-foreground">
          Add listing
        </Link>
      </div>
      <div className="flex flex-wrap gap-3">
        <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search title or reference" className="max-w-xs" />
        <select className="h-9 rounded-lg border border-input bg-transparent px-3 text-sm" value={status} onChange={(event) => setStatus(event.target.value)}>
          <option value="">All statuses</option>
          <option value="draft">Draft</option>
          <option value="published">Published</option>
          <option value="sold">Sold</option>
          <option value="rented">Rented</option>
          <option value="archived">Archived</option>
        </select>
        <Button type="button" variant="outline" onClick={() => load()}>Filter</Button>
      </div>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      {rows.length === 0 ? (
        <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">No listings match this filter.</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {rows.map((row) => {
            const image = coverOf(row);
            const location = [row.area?.name, row.city?.name].filter(Boolean).join(", ");
            const area = formatArea(row.area_value, row.area_unit);
            return (
              <article key={row.id} className="overflow-hidden rounded-2xl border bg-card shadow-sm transition hover:shadow-md">
                <Link href={`/panel/properties/${row.id}`} className="block">
                  <div className="relative aspect-[16/10] bg-muted">
                    {image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={image} alt={row.title} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full items-center justify-center text-sm text-muted-foreground">No photo</div>
                    )}
                    <span className="absolute left-3 top-3 rounded bg-background/95 px-2 py-1 text-[11px] font-semibold uppercase">
                      {row.purpose === "rent" ? "Rent" : "Sale"}
                    </span>
                  </div>
                </Link>
                <div className="flex flex-col gap-3 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-lg font-semibold">{row.price == null ? "Price on request" : formatPkr(row.price)}</p>
                      <Link href={`/panel/properties/${row.id}`} className="mt-1 block font-medium underline-offset-4 hover:underline">
                        {row.title}
                      </Link>
                      <p className="text-sm text-muted-foreground">{location || row.reference_code}</p>
                    </div>
                    <Badge>{row.status}</Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {[row.bedrooms != null ? `${row.bedrooms} bd` : null, row.bathrooms != null ? `${row.bathrooms} ba` : null, area]
                      .filter(Boolean)
                      .join(" · ") || row.reference_code}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Link href={`/panel/properties/${row.id}`} className="inline-flex h-8 items-center rounded-lg border px-3 text-sm">
                      Edit
                    </Link>
                    {row.status === "draft" ? <Button size="sm" onClick={() => changeStatus(row.id, "published")}>Publish</Button> : null}
                    {row.status === "published" && row.purpose === "sale" ? (
                      <Button size="sm" variant="outline" onClick={() => changeStatus(row.id, "sold")}>Sold</Button>
                    ) : null}
                    {row.status === "published" && row.purpose === "rent" ? (
                      <Button size="sm" variant="outline" onClick={() => changeStatus(row.id, "rented")}>Rented</Button>
                    ) : null}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
