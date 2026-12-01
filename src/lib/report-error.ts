/**
 * The one place errors go to be reported. By default it logs to the console; plug in an
 * error tracker once, at startup, and every caller reports there:
 *
 *   // src/providers/api-setup.ts
 *   setErrorReporter((error, context) => Sentry.captureException(error, { extra: context }));
 *
 * Callers: route error boundaries (error.tsx, global-error.tsx), unexpected API failures
 * (5xx, malformed responses; see api-setup.ts), queries that throw something other than an
 * ApiError (bugs), and storage failures.
 */

export type ErrorContext = Record<string, unknown>;
export type ErrorReporter = (error: unknown, context?: ErrorContext) => void;

const consoleReporter: ErrorReporter = (error, context) => {
  if (context) console.error(error, context);
  else console.error(error);
};

let reporter: ErrorReporter = consoleReporter;

/** Replaces the reporter (e.g. with Sentry). Pass `null` to go back to the console. */
export function setErrorReporter(next: ErrorReporter | null): void {
  reporter = next ?? consoleReporter;
}

/** Reports an error. Never throws: a failing reporter must not break the app. */
export function reportError(error: unknown, context?: ErrorContext): void {
  try {
    reporter(error, context);
  } catch (reporterError) {
    consoleReporter(reporterError, { while: "reporting", original: error });
  }
}
