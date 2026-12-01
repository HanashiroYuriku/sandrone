"use client";

import { RotateCwIcon, TriangleExclamationPointIcon } from "lucide-react";

import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { getErrorMessage } from "@/lib/api-client";
import { useTranslations } from "@/lib/i18n/react";

interface ErrorStateProps {
  /** The thrown error; its message is shown as the description. */
  error?: unknown;
  title?: string;
  onRetry?: () => void;
  /** Disables the retry button while the retry runs. */
  retrying?: boolean;
  variant?: "plain" | "bordered";
  className?: string;
}

/** Inline failure state for a query, with an optional retry. */
export function ErrorState({
  error,
  title,
  onRetry,
  retrying = false,
  variant = "plain",
  className,
}: ErrorStateProps) {
  const { t } = useTranslations();
  return (
    <EmptyState
      icon={TriangleExclamationPointIcon}
      title={title ?? t("errors.loadFailed")}
      description={getErrorMessage(error, t("errors.tryLater"))}
      variant={variant}
      className={className}
      action={
        onRetry ? (
          <Button variant="outline" size="sm" onClick={onRetry} disabled={retrying}>
            <RotateCwIcon aria-hidden className={retrying ? "animate-spin" : undefined} />
            {retrying ? t("common.retrying") : t("common.tryAgain")}
          </Button>
        ) : null
      }
    />
  );
}
