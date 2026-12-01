import type { FieldPath, FieldValues, UseFormSetError } from "react-hook-form";

import { ApiError, getErrorMessage } from "@/lib/api-client";

/** Where `applyServerErrors` puts messages that belong to no field. Render with `FormRootError`. */
export const SERVER_ERROR_KEY = "root.server" as const;

export interface ApplyServerErrorsOptions<T extends FieldValues> {
  /**
   * Fields the form renders. Server errors for other keys are shown in the root message
   * instead of being set on a field nobody can see. Omit to accept every key.
   */
  fields?: readonly FieldPath<T>[];
  /**
   * Server field name → form field name, for requests whose body names a field differently
   * from the form (e.g. `{ newPassword: "password" }`).
   */
  rename?: Readonly<Record<string, FieldPath<T>>>;
}

/**
 * Maps a failed request onto a React Hook Form:
 * - `ApiError.fieldErrors` (`{ price: ["Must be positive"] }`) go to their fields, and
 *   the first one is focused;
 * - anything else becomes `errors.root.server`, shown by `FormRootError`.
 *
 * Root errors are cleared on the next submit, so a retry starts clean.
 */
export function applyServerErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  { fields, rename }: ApplyServerErrorsOptions<T> = {},
): void {
  const unmatched: string[] = [];
  let focused = false;

  if (ApiError.is(error)) {
    for (const [serverKey, messages] of Object.entries(error.fieldErrors)) {
      const key = rename?.[serverKey] ?? serverKey;
      const message = messages[0];
      if (!message) continue;
      if (fields && !fields.includes(key as FieldPath<T>)) {
        unmatched.push(message);
        continue;
      }
      setError(key as FieldPath<T>, { type: "server", message }, { shouldFocus: !focused });
      focused = true;
    }
  }

  // Field errors explain themselves; show the general message only when none were mapped,
  // or when some belong to fields the form doesn't render.
  if (!focused || unmatched.length > 0) {
    const message = unmatched.length > 0 ? unmatched.join(" ") : getErrorMessage(error);
    setError(SERVER_ERROR_KEY, { type: "server", message });
  }
}
