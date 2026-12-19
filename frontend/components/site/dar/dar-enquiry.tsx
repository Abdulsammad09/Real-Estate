"use client";

import { FormEvent, useState } from "react";
import { siteFetch } from "@/lib/site-fetch";

export function DarEnquiry({ propertyId, propertyTitle, enabled }: { propertyId: number; propertyTitle: string; enabled: boolean }) {
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!enabled) return;
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError("");
    const response = await siteFetch("/api/site/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        name: String(form.get("name") ?? ""),
        phone: String(form.get("phone") ?? ""),
        message: String(form.get("message") ?? ""),
        property_id: propertyId,
        source: "inquiry_form",
        website: String(form.get("website") ?? ""),
      }),
    });
    const payload = await response.json().catch(() => ({}));
    setPending(false);
    if (!response.ok) {
      const firstError = payload.errors ? Object.values(payload.errors as Record<string, string[]>)[0]?.[0] : null;
      setError(firstError ?? payload.message ?? "Could not send the inquiry.");
      return;
    }
    setSent(true);
  }

  if (sent) {
    return (
      <div className="rounded-2xl border border-border bg-card p-5">
        <p className="font-semibold">Enquiry sent</p>
        <p className="mt-2 text-sm text-muted-foreground">Thank you. The agent will contact you about {propertyTitle}.</p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="rounded-2xl border border-border bg-card p-5">
      <h2 className="text-lg font-semibold">Send an enquiry</h2>
      <p className="mt-1 text-sm text-muted-foreground">Ask about availability, price or a visit.</p>
      <div className="mt-4 space-y-3">
        <label className="grid gap-1 text-sm font-medium">
          Full name
          <input name="name" required disabled={!enabled || pending} className="h-10 rounded-lg border border-input bg-background px-3 text-sm font-normal" />
        </label>
        <label className="grid gap-1 text-sm font-medium">
          Phone
          <input name="phone" required disabled={!enabled || pending} placeholder="03XX XXXXXXX" className="h-10 rounded-lg border border-input bg-background px-3 text-sm font-normal" />
        </label>
        <label className="grid gap-1 text-sm font-medium">
          Message
          <textarea name="message" required disabled={!enabled || pending} className="min-h-28 rounded-lg border border-input bg-background px-3 py-2 text-sm font-normal" defaultValue={`I am interested in ${propertyTitle}.`} />
        </label>
        <input name="website" tabIndex={-1} autoComplete="off" className="hidden" />
        {error ? <p className="text-sm text-red-700">{error}</p> : null}
        <button type="submit" disabled={!enabled || pending} className="h-11 w-full rounded-lg bg-primary text-sm font-medium text-primary-foreground disabled:opacity-60">
          Send enquiry
        </button>
      </div>
    </form>
  );
}
