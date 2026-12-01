"use client";

import { CircleExclamationPointIcon } from "lucide-react";
import type { FieldErrors, FieldValues } from "react-hook-form";

import { Alert, AlertDescription } from "@/components/ui/alert";

/**
 * Shows the form-level message `applyServerErrors` stores in `errors.root.server`
 * (e.g. "Invalid email or password", "Unable to reach the server").
 *
 *   <FormRootError errors={form.formState.errors} />
 */
export function FormRootError<T extends FieldValues>({ errors }: { errors: FieldErrors<T> }) {
  const message = errors.root?.server?.message;
  if (!message) return null;

  return (
    <Alert variant="destructive" aria-live="polite">
      <CircleExclamationPointIcon />
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  );
}
