import type { Metadata } from "next";
import { MortgageCalculator } from "@/components/site/mortgage-calculator";
import { tenantMetadata } from "@/lib/seo/metadata";
import { getSiteCopy } from "@/lib/site-locale-server";

export function generateMetadata(): Promise<Metadata> {
  return tenantMetadata({
    title: "Mortgage calculator",
    description: "Estimate a monthly property installment in PKR.",
    path: "/mortgage",
  });
}

export default async function MortgagePage() {
  const t = await getSiteCopy();
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6 px-4 py-10">
      <div>
        <h1 className="text-3xl font-semibold text-slate-900">{t.mortgageTitle}</h1>
        <p className="mt-2 text-sm text-slate-600">{t.mortgageCopy}</p>
      </div>
      <MortgageCalculator />
    </div>
  );
}
