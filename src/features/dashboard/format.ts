import { formatCurrency, formatDate } from "@/lib/utils";

/** "Rp 12,3 jt": for axes, labels and KPI tiles where the full amount is too long. */
export function formatCompactCurrency(value: number): string {
  return formatCurrency(value, { notation: "compact", maximumFractionDigits: 1 });
}

/**
 * Formats a `YYYY-MM-DD` day key. Noon keeps the date stable when the configured time
 * zone differs from the browser's.
 */
export function formatDay(
  day: string,
  options: Intl.DateTimeFormatOptions & { locale?: string } = { day: "numeric", month: "short" },
): string {
  return formatDate(`${day}T12:00:00`, options);
}
