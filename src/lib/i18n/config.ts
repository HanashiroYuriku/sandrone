/**
 * Supported UI languages. Add one by adding it here, writing `messages/<code>.ts` (the
 * compiler lists every missing key) and registering it in `messages/index.ts`.
 */
export const LOCALES = ["id", "en"] as const;

export type Locale = (typeof LOCALES)[number];

export interface LocaleInfo {
  /** The language's own name, as shown in the language menu. */
  label: string;
  /**
   * BCP 47 tag for Intl formatting and `<html lang>`. English uses `en-ID`: English words
   * with Indonesian number and date conventions ("Rp 12.500", "1 Dec 2026, 10.55").
   * Use `en-US` instead for a US-style audience.
   */
  intl: string;
}

export const LOCALE_INFO: Record<Locale, LocaleInfo> = {
  id: { label: "Bahasa Indonesia", intl: "id-ID" },
  en: { label: "English", intl: "en-ID" },
};

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

/** The first supported language in the browser's preference list (`navigator.languages`). */
export function matchLocale(languages: readonly string[], fallback: Locale): Locale {
  for (const language of languages) {
    const base = language.toLowerCase().split("-")[0];
    if (isLocale(base)) return base;
  }
  return fallback;
}
