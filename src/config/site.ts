import { env } from "@/config/env";
import type { Locale } from "@/lib/i18n/config";

export type ThemePreference = "light" | "dark" | "system";

export interface SiteConfig {
  name: string;
  shortName: string;
  description: string;
  url: string;
  /**
   * UI language when the browser asks for none of the supported ones, and for the
   * prerendered HTML. Number and date formats follow the active language
   * (see `LOCALE_INFO` in src/lib/i18n/config.ts).
   */
  defaultLocale: Locale;
  /** ISO 4217 code used by formatCurrency(). */
  currency: string;
  timeZone: string;
  defaultTheme: ThemePreference;
}

export const siteConfig: SiteConfig = {
  name: "Sandrone",
  shortName: "Sandrone",
  description: "Enterprise frontend base for SaaS, ERP, Kiosk/POS and admin dashboards.",
  url: env.NEXT_PUBLIC_APP_URL,
  defaultLocale: "id",
  currency: "IDR",
  timeZone: "Asia/Jakarta",
  defaultTheme: "system",
};
