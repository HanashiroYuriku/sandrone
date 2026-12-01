import type { z } from "zod";

import { mockError } from "@/mocks/mock-fetch";
import type { FieldErrors } from "@/types/api";

/**
 * Seeded pseudo-random numbers (mulberry32), so generated demo data is the same for
 * every visitor and every reload.
 */
export function createRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A 422 response in the shape the API client normalizes into `ApiError.fieldErrors`. */
export function mockValidationError(
  errors: FieldErrors,
  message = "Some fields need attention.",
): Response {
  return mockError(422, message, { code: "VALIDATION_ERROR", errors });
}

/** Turns a failed Zod parse into a 422, keyed by field path ("lines.0.quantity"). */
export function mockZodError(error: z.ZodError): Response {
  const errors: FieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_";
    (errors[key] ??= []).push(issue.message);
  }
  return mockValidationError(errors);
}
