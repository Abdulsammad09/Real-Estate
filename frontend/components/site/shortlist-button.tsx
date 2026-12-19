"use client";

import { Heart } from "lucide-react";
import { useEffect, useState } from "react";
import { useSiteLocale } from "@/components/site/site-locale";
import { readShortlist, subscribeShortlist, toggleShortlist } from "@/lib/shortlist";

export function ShortlistButton({
  listingId,
  title,
  className = "",
}: {
  listingId: number;
  title: string;
  className?: string;
}) {
  const { t } = useSiteLocale();
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const sync = () => setSaved(readShortlist().includes(listingId));
    sync();
    return subscribeShortlist(sync);
  }, [listingId]);

  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={saved ? `${t.saved}: ${title}` : `${t.save}: ${title}`}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        toggleShortlist(listingId);
      }}
      className={`inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-sm hover:bg-slate-50 ${className}`}
    >
      <Heart className={`size-3.5 ${saved ? "fill-slate-900 text-slate-900" : ""}`} />
      {saved ? t.saved : t.save}
    </button>
  );
}
