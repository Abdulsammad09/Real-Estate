"use client";

import { useEffect, useState } from "react";
import { PropertyCard } from "@/components/site/property-card";
import { useSiteLocale } from "@/components/site/site-locale";
import { siteFetch } from "@/lib/site-fetch";
import { readShortlist, subscribeShortlist } from "@/lib/shortlist";
import type { SiteListing } from "@/lib/site-api";

export function SavedListings() {
  const { t } = useSiteLocale();
  const [listings, setListings] = useState<SiteListing[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const ids = readShortlist();
      if (ids.length === 0) {
        if (!cancelled) {
          setListings([]);
          setError("");
          setLoading(false);
        }
        return;
      }

      const response = await siteFetch(`/api/site/shortlist?ids=${ids.join(",")}`, {
        headers: { Accept: "application/json" },
        cache: "no-store",
      });
      const payload = await response.json().catch(() => ({}));
      if (cancelled) {
        return;
      }
      if (!response.ok) {
        setError(payload.message ?? "Could not load saved listings.");
        setLoading(false);
        return;
      }
      setError("");
      setListings(Array.isArray(payload.data) ? payload.data : []);
      setLoading(false);
    }

    void load();
    return subscribeShortlist(() => {
      setLoading(true);
      void load();
    });
  }, []);

  if (loading) {
    return <p className="text-sm text-slate-600">{t.savedLoading}</p>;
  }

  if (error) {
    return <p className="text-sm text-red-700">{error}</p>;
  }

  if (listings.length === 0) {
    return (
      <p className="border border-dashed border-slate-300 bg-white px-6 py-12 text-center text-sm text-slate-600">
        {t.savedEmpty}
      </p>
    );
  }

  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {listings.map((listing) => (
        <PropertyCard key={listing.id} listing={listing} />
      ))}
    </div>
  );
}
