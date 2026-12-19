import { EmbedCalculator } from "@/components/site/embed-calculator";
import { getSiteSettings } from "@/lib/site-api";

export default async function EmbedCalculatorPage() {
  const settings = await getSiteSettings();

  if (settings.kind !== "ok") {
    return <p className="p-4 text-sm text-slate-600">This calculator is not available.</p>;
  }

  return <EmbedCalculator agencyName={settings.data.name} />;
}
