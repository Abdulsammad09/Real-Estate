"use client";

import { SiteLink } from "@/components/site/site-path";
import { useEffect, useState } from "react";
import { useSiteLocale } from "@/components/site/site-locale";
import { readShortlist, subscribeShortlist } from "@/lib/shortlist";

export function SavedNavLink() {
  const { t } = useSiteLocale();
  const [count, setCount] = useState(0);

  useEffect(() => {
    const sync = () => setCount(readShortlist().length);
    sync();
    return subscribeShortlist(sync);
  }, []);

  return (
    <SiteLink href="/saved" className="hover:text-slate-950">
      {t.saved}{count > 0 ? ` (${count})` : ""}
    </SiteLink>
  );
}
