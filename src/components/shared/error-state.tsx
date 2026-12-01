"use client";

import { RotateCwIcon, TriangleExclamationPointIcon } from "lucide-react";

import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { getErrorMessage } from "@/lib/api-client";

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
  title = "Couldn't load this data",
  onRetry,
  retrying = false,
  variant = "plain",
  className,
}: ErrorStateProps) {
  return (
    <EmptyState
      icon={TriangleExclamationPointIcon}
      title={title}
      description={getErrorMessage(error, "Something went wrong. Try again in a moment.")}
      variant={variant}
      className={className}
      action={
        onRetry ? (
          <Button variant="outline" size="sm" onClick={onRetry} disabled={retrying}>
            <RotateCwIcon aria-hidden className={retrying ? "animate-spin" : undefined} />
            {retrying ? "Retrying…" : "Try again"}
          </Button>
        ) : null
      }
    />
  );
}
