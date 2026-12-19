export const KANAL_MARLA = 20;
export const SQYD_SQFT = 9;
export const DEFAULT_MARLA_SQFT = 225;

export const MARLA_SIZES = [
  { sqft: 225, label: "225 sq ft", note: "Housing societies, including DHA and Bahria Town. This is the default used by this platform." },
  { sqft: 250, label: "250 sq ft", note: "Used by some authorities and private schemes." },
  { sqft: 272, label: "272 sq ft", note: "Offered by the Punjab land-record calculator for many districts outside Lahore." },
  { sqft: 272.25, label: "272.25 sq ft", note: "Revenue-record marla. 160 of these make one acre." },
] as const;

export type AreaUnit = "marla" | "kanal" | "sqft" | "sqyd";

export function areaToSqft(value: number, unit: AreaUnit, marlaSqft: number): number {
  if (unit === "marla") {
    return value * marlaSqft;
  }
  if (unit === "kanal") {
    return value * KANAL_MARLA * marlaSqft;
  }
  if (unit === "sqyd") {
    return value * SQYD_SQFT;
  }
  return value;
}

export function sqftToUnits(sqft: number, marlaSqft: number) {
  const marla = sqft / marlaSqft;
  return {
    sqft,
    sqyd: sqft / SQYD_SQFT,
    marla,
    kanal: marla / KANAL_MARLA,
  };
}

export function formatMeasure(value: number): string {
  if (!Number.isFinite(value)) {
    return "—";
  }
  const rounded = Math.round(value * 100) / 100;
  return rounded.toLocaleString("en-PK", { maximumFractionDigits: 2 });
}
