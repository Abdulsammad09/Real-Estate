"use client";

import { FormEvent, useState } from "react";
import { useSiteLocale } from "@/components/site/site-locale";
import { formatPkr } from "@/lib/format";

export function MortgageCalculator() {
  const [price, setPrice] = useState("25000000");
  const [down, setDown] = useState("5000000");
  const [rate, setRate] = useState("18");
  const [years, setYears] = useState("20");
  const { t } = useSiteLocale();
  const [monthly, setMonthly] = useState<number | null>(null);

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const principal = Math.max(0, Number(price) - Number(down));
    const months = Math.max(1, Number(years) * 12);
    const monthlyRate = Number(rate) / 100 / 12;
    if (!Number.isFinite(principal) || principal <= 0) {
      setMonthly(0);
      return;
    }
    if (monthlyRate === 0) {
      setMonthly(Math.round(principal / months));
      return;
    }
    const factor = (1 + monthlyRate) ** months;
    setMonthly(Math.round((principal * monthlyRate * factor) / (factor - 1)));
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-6">
      <label className="grid gap-1 text-sm">
        {t.pricePkr}
        <input className="h-10 rounded-lg border px-3" value={price} onChange={(event) => setPrice(event.target.value)} inputMode="numeric" />
      </label>
      <label className="grid gap-1 text-sm">
        {t.downPayment}
        <input className="h-10 rounded-lg border px-3" value={down} onChange={(event) => setDown(event.target.value)} inputMode="numeric" />
      </label>
      <label className="grid gap-1 text-sm">
        {t.rate}
        <input className="h-10 rounded-lg border px-3" value={rate} onChange={(event) => setRate(event.target.value)} inputMode="decimal" />
      </label>
      <label className="grid gap-1 text-sm">
        {t.term}
        <input className="h-10 rounded-lg border px-3" value={years} onChange={(event) => setYears(event.target.value)} inputMode="numeric" />
      </label>
      <button type="submit" className="h-10 rounded-full bg-slate-900 text-sm font-semibold text-white">
        {t.calculate}
      </button>
      {monthly != null ? (
        <p className="text-lg font-semibold text-slate-900">{t.monthly}: {formatPkr(monthly)}</p>
      ) : null}
    </form>
  );
}
