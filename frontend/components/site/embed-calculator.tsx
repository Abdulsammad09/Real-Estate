"use client";

import { FormEvent, useMemo, useState } from "react";
import { formatPkr } from "@/lib/format";
import { siteFetch } from "@/lib/site-fetch";
import { DEFAULT_MARLA_SQFT, areaToSqft, sqftToUnits, type AreaUnit } from "@/lib/marla";

function amount(value: string): number | null {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

export function EmbedCalculator({ agencyName }: { agencyName: string }) {
  const [area, setArea] = useState("5");
  const [unit, setUnit] = useState<AreaUnit>("marla");
  const [price, setPrice] = useState("15000000");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("");
  const [pending, setPending] = useState(false);

  const result = useMemo(() => {
    const typed = amount(area);
    const sqft = typed ? areaToSqft(typed, unit, DEFAULT_MARLA_SQFT) : null;
    if (!sqft) {
      return null;
    }
    const units = sqftToUnits(sqft, DEFAULT_MARLA_SQFT);
    const total = amount(price);
    return {
      marla: units.marla,
      total,
      rate: total ? total / units.marla : null,
    };
  }, [area, price, unit]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setStatus("");
    const summary = result
      ? `Calculator: ${area} ${unit}, about ${result.marla.toFixed(2)} marla` + (result.total ? `, price ${formatPkr(Math.round(result.total))}` : "")
      : "Calculator inquiry";
    const response = await siteFetch("/api/site/leads", {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        phone,
        email: email || null,
        message: summary,
        source: "calculator_widget",
      }),
    });
    const payload = await response.json().catch(() => ({}));
    setPending(false);
    if (!response.ok) {
      setStatus(payload.message ?? "Could not send the inquiry.");
      return;
    }
    setStatus(payload.message ?? "Thank you! We will contact you soon.");
    setName("");
    setPhone("");
    setEmail("");
  }

  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-4 p-4">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{agencyName}</p>
        <h1 className="text-xl font-semibold">Property calculator</h1>
        <p className="mt-1 text-sm text-slate-600">Estimate marla size and price, then send your number to the agency.</p>
      </div>
      <div className="grid gap-3 rounded-xl border border-slate-200 p-4">
        <label className="grid gap-1 text-sm">
          Area
          <input className="h-10 rounded-lg border px-3" value={area} onChange={(event) => setArea(event.target.value)} inputMode="decimal" />
        </label>
        <label className="grid gap-1 text-sm">
          Unit
          <select className="h-10 rounded-lg border px-3" value={unit} onChange={(event) => setUnit(event.target.value as AreaUnit)}>
            <option value="marla">Marla</option>
            <option value="kanal">Kanal</option>
            <option value="sqft">Sq ft</option>
            <option value="sqyd">Sq yd</option>
          </select>
        </label>
        <label className="grid gap-1 text-sm">
          Price (PKR)
          <input className="h-10 rounded-lg border px-3" value={price} onChange={(event) => setPrice(event.target.value)} inputMode="numeric" />
        </label>
        {result ? (
          <p className="text-sm text-slate-700">
            {result.marla.toFixed(2)} marla
            {result.rate ? ` · ${formatPkr(Math.round(result.rate))} per marla` : ""}
          </p>
        ) : (
          <p className="text-sm text-slate-500">Enter an area greater than zero.</p>
        )}
      </div>
      <form className="grid gap-3 rounded-xl border border-slate-200 p-4" onSubmit={onSubmit}>
        <label className="grid gap-1 text-sm">
          Name
          <input className="h-10 rounded-lg border px-3" value={name} onChange={(event) => setName(event.target.value)} required />
        </label>
        <label className="grid gap-1 text-sm">
          Phone
          <input className="h-10 rounded-lg border px-3" value={phone} onChange={(event) => setPhone(event.target.value)} required />
        </label>
        <label className="grid gap-1 text-sm">
          Email
          <input className="h-10 rounded-lg border px-3" value={email} onChange={(event) => setEmail(event.target.value)} type="email" />
        </label>
        <button className="h-10 rounded-lg bg-slate-900 text-sm font-medium text-white" disabled={pending} type="submit">
          {pending ? "Sending..." : "Send inquiry"}
        </button>
        {status ? <p className="text-sm text-slate-700">{status}</p> : null}
      </form>
    </main>
  );
}
