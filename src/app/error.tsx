"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RotateCwIcon, TriangleExclamationPointIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { useTranslations } from "@/lib/i18n/react";
import { reportError } from "@/lib/report-error";

interface ErrorPageProps {
  /** Errors thrown in Client Components may be any value, not only `Error`. */
  error: unknown;
  /** Re-fetches and re-renders the failed segment. */
  retry: () => void;
}

function getDigest(error: unknown): string | undefined {
  if (error instanceof Error && "digest" in error && typeof error.digest === "string") {
    return error.digest;
  }
  return undefined;
}

/** Error boundary for every route below the root layout. */
export default function ErrorPage({ error, retry }: ErrorPageProps) {
  const { t } = useTranslations();
  useEffect(() => {
    reportError(error, { boundary: "route", digest: getDigest(error) });
  }, [error]);

  const digest = getDigest(error);

  return (
    <main className="flex min-h-svh items-center justify-center p-6">
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <TriangleExclamationPointIcon />
          </EmptyMedia>
          <EmptyTitle>{t("error.title")}</EmptyTitle>
          <EmptyDescription>{t("error.description")}</EmptyDescription>
        </EmptyHeader>
        <EmptyContent className="flex-row justify-center gap-2">
          <Button type="button" onClick={() => retry()}>
            <RotateCwIcon aria-hidden />
            {t("common.tryAgain")}
          </Button>
          <Button asChild variant="outline">
            <Link href="/">{t("common.goHome")}</Link>
          </Button>
        </EmptyContent>
        {digest ? (
          <p className="font-mono text-xs text-muted-foreground">
            {t("error.reference", { digest })}
          </p>
        ) : null}
      </Empty>
    </main>
  );
}
