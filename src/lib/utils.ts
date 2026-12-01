import { siteConfig } from "@/config/site";
import { getIntlLocale } from "@/lib/i18n/store";

/**
 * Class merging (clsx-style conditionals + Tailwind conflict resolution).
 * Re-exported so app code has one import to swap if the engine ever changes.
 */
export { cn } from "cn";

/**
 * A unique id for client-generated records (idempotency keys, offline drafts).
 * `crypto.randomUUID()` only exists on HTTPS and localhost, so plain-HTTP deployments
 * (a kiosk on a LAN address) fall back to `crypto.getRandomValues`.
 */
export function createId(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

type DateInput = Date | string | number;

function toDate(value: DateInput): Date | undefined {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

export function formatCurrency(
  amount: number,
  options: Intl.NumberFormatOptions & { currency?: string; locale?: string } = {},
): string {
  const { currency = siteConfig.currency, locale = getIntlLocale(), ...rest } = options;
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    // IDR and other zero-decimal currencies read cleaner without ",00".
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
    ...rest,
  }).format(amount);
}

export function formatNumber(
  value: number,
  options: Intl.NumberFormatOptions & { locale?: string } = {},
): string {
  const { locale = getIntlLocale(), ...rest } = options;
  return new Intl.NumberFormat(locale, rest).format(value);
}

/** Compact form for KPI tiles: 1.250.000 → "1,3 jt" (id-ID). */
export function formatCompactNumber(value: number, locale: string = getIntlLocale()): string {
  return new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 }).format(
    value,
  );
}

export function formatDate(
  value: DateInput,
  options: Intl.DateTimeFormatOptions & { locale?: string } = { dateStyle: "medium" },
): string {
  const date = toDate(value);
  if (!date) return "—";
  const { locale = getIntlLocale(), ...rest } = options;
  return new Intl.DateTimeFormat(locale, { timeZone: siteConfig.timeZone, ...rest }).format(date);
}

export function formatDateTime(value: DateInput): string {
  return formatDate(value, { dateStyle: "medium", timeStyle: "short" });
}

/** "Hanashiro Yuriku" → "HY", for avatar fallbacks. */
export function getInitials(name: string, max = 2): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, max)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}
