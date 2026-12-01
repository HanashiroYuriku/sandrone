import { createJSONStorage, persist } from "zustand/middleware";
import { createStore } from "zustand/vanilla";

import { siteConfig } from "@/config/site";
import { isLocale, LOCALE_INFO, matchLocale, type Locale } from "@/lib/i18n/config";

/*
 * The language store, without React: formatters in src/lib/utils.ts read it, and those
 * are imported by Server Components too, which must not pull in React hooks. The React
 * side (useLocale, useTranslations) lives in react.tsx.
 */

interface LocaleState {
  /** The user's explicit choice; `null` follows the browser's language. */
  chosen: Locale | null;
  setLocale: (locale: Locale | null) => void;
}

export const localeStore = createStore<LocaleState>()(
  persist(
    (set) => ({
      chosen: null,
      setLocale: (locale) => set({ chosen: locale }),
    }),
    {
      name: "sandrone-locale",
      storage: createJSONStorage(() => window.localStorage),
      partialize: (state) => ({ chosen: state.chosen }),
      merge: (persisted, current) => {
        const chosen = (persisted as Partial<LocaleState> | undefined)?.chosen;
        return { ...current, chosen: isLocale(chosen) ? chosen : null };
      },
    },
  ),
);

function browserLocale(): Locale {
  if (typeof navigator === "undefined") return siteConfig.defaultLocale;
  const languages = navigator.languages?.length ? navigator.languages : [navigator.language];
  return matchLocale(languages, siteConfig.defaultLocale);
}

/** The active language, outside React (formatters, toasts, request headers). */
export function getLocale(): Locale {
  // Prerendering always uses the default, like the first client render (see useLocale).
  if (typeof window === "undefined") return siteConfig.defaultLocale;
  return localeStore.getState().chosen ?? browserLocale();
}

/** The Intl tag of the active language, e.g. "id-ID". */
export function getIntlLocale(): string {
  return LOCALE_INFO[getLocale()].intl;
}
