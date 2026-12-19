"use client";

import { useEffect, useState } from "react";
import { siteFetch } from "@/lib/site-fetch";

export function UnsubscribeSavedSearch({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [message, setMessage] = useState("Stopping these alerts...");

  useEffect(() => {
    let cancelled = false;

    async function run() {
      const params = await searchParams;
      const raw = params.token;
      const token = Array.isArray(raw) ? raw[0] : raw;
      if (!token) {
        if (!cancelled) {
          setMessage("This unsubscribe link is missing its token.");
        }
        return;
      }

      const response = await siteFetch("/api/site/saved-searches/unsubscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ token }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!cancelled) {
        setMessage(response.ok ? payload.message ?? "You will no longer receive these alerts." : payload.message ?? "Could not unsubscribe.");
      }
    }

    void run();
    return () => {
      cancelled = true;
    };
  }, [searchParams]);

  return <p className="text-sm text-slate-700">{message}</p>;
}
