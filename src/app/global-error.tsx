"use client";

import { useEffect } from "react";

import { LOCALE_INFO } from "@/lib/i18n/config";
import { useTranslations } from "@/lib/i18n/react";
import { reportError } from "@/lib/report-error";

import "./globals.css";

interface GlobalErrorProps {
  error: unknown;
  retry: () => void;
}

/**
 * Last-resort boundary for errors in the root layout itself. It replaces the whole
 * document, so it renders its own <html>/<body> and can't rely on app providers (the
 * language store is a plain module, so translations still work).
 */
export default function GlobalError({ error, retry }: GlobalErrorProps) {
  const { t, locale } = useTranslations();
  useEffect(() => {
    reportError(error, { boundary: "global" });
  }, [error]);

  return (
    <html lang={LOCALE_INFO[locale].intl}>
      <body className="flex min-h-svh items-center justify-center bg-background p-6 font-sans text-foreground antialiased">
        <title>{t("error.title")}</title>
        <main className="max-w-sm space-y-4 text-center">
          <h1 className="text-2xl font-semibold tracking-tight">{t("error.title")}</h1>
          <p className="text-sm text-muted-foreground">{t("error.appFailed")}</p>
          <button
            type="button"
            onClick={() => retry()}
            className="inline-flex h-9 items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/80"
          >
            {t("common.tryAgain")}
          </button>
        </main>
      </body>
    </html>
  );
}
