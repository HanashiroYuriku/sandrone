"use client";

import { Fragment, useEffect, useMemo, useSyncExternalStore, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { useStore } from "zustand";

import { findNavItem } from "@/config/navigation";
import { siteConfig } from "@/config/site";
import { LOCALE_INFO, type Locale } from "@/lib/i18n/config";
import { getLocale, localeStore } from "@/lib/i18n/store";
import { translatorFor, type MessageKey } from "@/lib/i18n/translate";

export { translate } from "@/lib/i18n/translate";

/**
 * The active language in React. Prerendered HTML and the first client render use the
 * default language, then the user's switches in, so hydration always matches.
 */
export function useLocale(): Locale {
  return useSyncExternalStore(
    (onChange) => localeStore.subscribe(onChange),
    getLocale,
    () => siteConfig.defaultLocale,
  );
}

/**
 * `t` for the active language, plus the language itself and a setter.
 *
 *   const { t } = useTranslations();
 *   t("items.title");                     // "Items" / "Barang"
 *   t("dataTable.selected", { count: 3 }); // "3 selected" / "3 dipilih"
 */
export function useTranslations() {
  const locale = useLocale();
  const chosen = useStore(localeStore, (state) => state.chosen);
  const setLocale = useStore(localeStore, (state) => state.setLocale);
  return {
    t: translatorFor(locale),
    locale,
    /** `null` while following the browser's language. */
    chosen,
    setLocale,
    intlLocale: LOCALE_INFO[locale].intl,
  };
}

/** Page titles for routes outside the navigation menu. */
const ROUTE_TITLES: Record<string, MessageKey> = {
  "/login": "auth.signIn.title",
  "/forgot-password": "auth.forgotPassword.title",
  "/reset-password": "auth.resetPassword.title",
  "/verify-email": "auth.verifyEmail.title",
};

/**
 * Applies the language to the whole app:
 * - re-renders everything once when it changes (keyed subtree), so formatted numbers and
 *   dates pick up the new locale too;
 * - keeps `<html lang>` and the tab title in step.
 */
export function I18nProvider({ children }: { children: ReactNode }) {
  const locale = useLocale();
  const pathname = usePathname();
  const t = translatorFor(locale);

  const titleKey = useMemo(() => {
    const path = pathname.replace(/\/+$/, "") || "/";
    return ROUTE_TITLES[path] ?? findNavItem(path)?.title;
  }, [pathname]);

  useEffect(() => {
    document.documentElement.lang = LOCALE_INFO[locale].intl;
  }, [locale]);

  useEffect(() => {
    if (!titleKey) return;
    const desired = `${t(titleKey)} · ${siteConfig.shortName}`;
    const apply = () => {
      if (document.title !== desired) document.title = desired;
    };
    apply();
    // Next.js writes the page's metadata title (default language) on client navigations,
    // sometimes after this effect has run: put the translated title back whenever it does.
    const observer = new MutationObserver(apply);
    observer.observe(document.head, { subtree: true, childList: true, characterData: true });
    return () => observer.disconnect();
  }, [t, titleKey]);

  return <Fragment key={locale}>{children}</Fragment>;
}
