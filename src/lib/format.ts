const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const usdCents = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });

/** Whole dollars for headline numbers, cents for small ones, where they matter. */
export function money(value: number): string {
  if (Math.abs(value) > 0 && Math.abs(value) < 10) return usdCents.format(value);
  return usd.format(value);
}

export function money2(value: number): string {
  return usdCents.format(value);
}

export function percent(value: number): string {
  return `${Math.round(value * 100)}%`;
}

export function count(value: number): string {
  return value >= 10_000 ? compact.format(value) : value.toLocaleString("en-US");
}
