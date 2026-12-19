"use client";

import { useMemo, useState } from "react";
import { useSiteLocale } from "@/components/site/site-locale";
import { formatPkr } from "@/lib/format";
import {
  DEFAULT_MARLA_SQFT,
  MARLA_SIZES,
  areaToSqft,
  formatMeasure,
  sqftToUnits,
  type AreaUnit,
} from "@/lib/marla";

type PriceMode = "total" | "rate";

function parseAmount(value: string): number | null {
  const amount = Number(value);
  return Number.isFinite(amount) && amount > 0 ? amount : null;
}

export function MarlaCalculator() {
  const { t } = useSiteLocale();
  const [marlaSqft, setMarlaSqft] = useState<number>(DEFAULT_MARLA_SQFT);
  const [area, setArea] = useState("5");
  const [unit, setUnit] = useState<AreaUnit>("marla");
  const [length, setLength] = useState("");
  const [width, setWidth] = useState("");
  const [mode, setMode] = useState<PriceMode>("total");
  const [price, setPrice] = useState("15000000");

  const selected = MARLA_SIZES.find((item) => item.sqft === marlaSqft) ?? MARLA_SIZES[0];

  const result = useMemo(() => {
    const plotLength = parseAmount(length);
    const plotWidth = parseAmount(width);
    const fromSides = plotLength && plotWidth ? plotLength * plotWidth : null;
    const typed = parseAmount(area);
    const sqft = fromSides ?? (typed ? areaToSqft(typed, unit, marlaSqft) : null);
    if (!sqft) {
      return null;
    }
    const units = sqftToUnits(sqft, marlaSqft);
    const entered = parseAmount(price);
    const total = mode === "total" ? entered : entered ? entered * units.marla : null;
    const rate = total ? total / units.marla : mode === "rate" ? entered : null;
    return { units, total, rate, fromSides: Boolean(fromSides) };
  }, [area, length, marlaSqft, mode, price, unit, width]);

  return (
    <section id="calculator" className="scroll-mt-24 border-y border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-950">
      <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-10 lg:grid-cols-[1.05fr_0.95fr]">
        <div>
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{t.areaAndPrice}</p>
          <h2 className="mt-1 text-2xl font-semibold text-slate-900 dark:text-slate-50">{t.marlaCalculator}</h2>
          <p className="mt-3 max-w-xl text-sm leading-6 text-slate-600 dark:text-slate-300">
            {t.marlaCopy}
          </p>
          <p className="mt-3 max-w-xl text-sm leading-6 text-slate-600 dark:text-slate-300">
            {t.marlaNote} {selected.note} {t.checkRegistry}
          </p>

          <div className="mt-6 grid gap-4">
            <fieldset>
              <legend className="text-sm font-medium text-slate-800 dark:text-slate-100">{t.marlaSize}</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {MARLA_SIZES.map((item) => (
                  <button
                    key={item.sqft}
                    type="button"
                    onClick={() => setMarlaSqft(item.sqft)}
                    className={`rounded-lg border px-3 py-2 text-sm ${
                      marlaSqft === item.sqft
                        ? "border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900"
                        : "border-slate-300 bg-white text-slate-800 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="grid gap-3 sm:grid-cols-[1fr_9rem]">
              <label className="grid gap-1 text-sm font-medium text-slate-800 dark:text-slate-100">
                {t.area}
                <input
                  value={area}
                  onChange={(event) => setArea(event.target.value)}
                  inputMode="decimal"
                  className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm font-normal text-slate-900 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-50"
                />
              </label>
              <label className="grid gap-1 text-sm font-medium text-slate-800 dark:text-slate-100">
                {t.unit}
                <select
                  value={unit}
                  onChange={(event) => setUnit(event.target.value as AreaUnit)}
                  className="h-10 rounded-lg border border-slate-300 bg-white px-2 text-sm font-normal text-slate-900 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-50"
                >
                  <option value="marla">{t.marla}</option>
                  <option value="kanal">{t.kanal}</option>
                  <option value="sqft">{t.sqft}</option>
                  <option value="sqyd">{t.sqyd}</option>
                </select>
              </label>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1 text-sm font-medium text-slate-800 dark:text-slate-100">
                {t.lengthFeet}
                <input
                  value={length}
                  onChange={(event) => setLength(event.target.value)}
                  inputMode="decimal"
                  className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm font-normal dark:border-slate-600 dark:bg-slate-900 dark:text-slate-50"
                />
              </label>
              <label className="grid gap-1 text-sm font-medium text-slate-800 dark:text-slate-100">
                {t.widthFeet}
                <input
                  value={width}
                  onChange={(event) => setWidth(event.target.value)}
                  inputMode="decimal"
                  className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm font-normal dark:border-slate-600 dark:bg-slate-900 dark:text-slate-50"
                />
              </label>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setMode("total")}
                className={`rounded-lg px-3 py-2 text-sm ${mode === "total" ? "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900" : "border border-slate-300 bg-white text-slate-800 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"}`}
              >
                {t.priceToRate}
              </button>
              <button
                type="button"
                onClick={() => setMode("rate")}
                className={`rounded-lg px-3 py-2 text-sm ${mode === "rate" ? "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900" : "border border-slate-300 bg-white text-slate-800 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"}`}
              >
                {t.rateToTotal}
              </button>
            </div>

            <label className="grid gap-1 text-sm font-medium text-slate-800 dark:text-slate-100">
              {mode === "total" ? t.totalPricePkr : t.ratePerMarlaPkr}
              <input
                value={price}
                onChange={(event) => setPrice(event.target.value)}
                inputMode="numeric"
                className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm font-normal dark:border-slate-600 dark:bg-slate-900 dark:text-slate-50"
              />
            </label>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-900">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-50">{t.result}</h3>
          {result ? (
            <>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                {result.fromSides ? t.fromSides : t.fromValue} {t.usingMarla} {marlaSqft} {t.sqftPerMarla}
              </p>
              <dl className="mt-4 grid grid-cols-2 gap-3">
                <Result label={t.marla} value={formatMeasure(result.units.marla)} />
                <Result label={t.kanal} value={formatMeasure(result.units.kanal)} />
                <Result label={t.sqft} value={formatMeasure(result.units.sqft)} />
                <Result label={t.sqyd} value={formatMeasure(result.units.sqyd)} />
                <Result label={t.totalPrice} value={result.total ? formatPkr(Math.round(result.total)) : t.enterPrice} />
                <Result label={t.pricePerMarla} value={result.rate ? formatPkr(Math.round(result.rate)) : t.enterPrice} />
                <Result
                  label={t.pricePerSqft}
                  value={result.total ? formatPkr(Math.round(result.total / result.units.sqft)) : "—"}
                />
                <Result
                  label={t.pricePerSqyd}
                  value={result.total ? formatPkr(Math.round(result.total / result.units.sqyd)) : "—"}
                />
              </dl>
              <p className="mt-4 text-xs leading-5 text-slate-500 dark:text-slate-400">
                {t.conversionNote} 5 {t.marla} = {formatMeasure(5 * marlaSqft)} {t.sqft}.
              </p>
            </>
          ) : (
            <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">{t.enterArea}</p>
          )}
        </div>
      </div>
    </section>
  );
}

function Result({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-slate-50 px-3 py-3 dark:bg-slate-800">
      <dt className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">{label}</dt>
      <dd className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-50">{value}</dd>
    </div>
  );
}
