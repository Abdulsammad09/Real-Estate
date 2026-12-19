export function formatPkr(amount: number): string {
  if (!Number.isFinite(amount)) {
    return "PKR 0";
  }

  const value = Math.trunc(amount);

  if (value >= 10_000_000) {
    return `PKR ${trimDecimal(value / 10_000_000)} Crore`;
  }

  if (value >= 100_000) {
    return `PKR ${trimDecimal(value / 100_000)} Lac`;
  }

  return `PKR ${value.toLocaleString("en-PK")}`;
}

function trimDecimal(value: number): string {
  return value.toFixed(2).replace(/\.00$/, "").replace(/(\.\d)0$/, "$1");
}

export function digitsOnly(phone: string | null | undefined): string {
  return (phone ?? "").replace(/\D+/g, "");
}

export function telHref(phone: string | null | undefined): string | null {
  const digits = digitsOnly(phone);
  return digits ? `tel:+${digits.startsWith("92") ? digits : digits}` : null;
}

export function whatsappHref(phone: string | null | undefined): string | null {
  const digits = digitsOnly(phone);
  if (!digits) {
    return null;
  }
  const canonical = digits.startsWith("92") ? digits : digits.startsWith("0") ? `92${digits.slice(1)}` : digits;
  return `https://wa.me/${canonical}`;
}

export const MARLA_SQFT = 225;

export function pricePerMarla(
  price: number | null | undefined,
  areaSqft: number | null | undefined,
  areaValue?: number | string | null,
  areaUnit?: string | null,
): string | null {
  if (price == null || !Number.isFinite(price) || price <= 0) {
    return null;
  }

  let marla = 0;
  if (areaSqft != null && Number.isFinite(areaSqft) && areaSqft > 0) {
    marla = areaSqft / MARLA_SQFT;
  } else {
    const value = Number(areaValue);
    if (!Number.isFinite(value) || value <= 0) {
      return null;
    }
    if (areaUnit === "marla") {
      marla = value;
    } else if (areaUnit === "kanal") {
      marla = value * 20;
    } else if (areaUnit === "sqft") {
      marla = value / MARLA_SQFT;
    } else if (areaUnit === "sqyd") {
      marla = (value * 9) / MARLA_SQFT;
    }
  }

  if (marla <= 0) {
    return null;
  }

  return `${formatPkr(Math.round(price / marla))} per marla`;
}

export function formatArea(value: number | string | null | undefined, unit: string | null | undefined): string | null {
  if (value === null || value === undefined || value === "") {
    return null;
  }
  const labels: Record<string, string> = {
    marla: "Marla",
    kanal: "Kanal",
    sqft: "sq ft",
    sqyd: "sq yd",
  };
  const label = unit ? (labels[unit] ?? unit) : "";
  return `${value} ${label}`.trim();
}
