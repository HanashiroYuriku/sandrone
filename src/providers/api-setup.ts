import { registerAuth } from "@/features/auth/setup";
import { API_ERROR_CODES, apiClient } from "@/lib/api-client";
import { getIntlLocale } from "@/lib/i18n/store";
import { reportError } from "@/lib/report-error";

/**
 * Wires the API client once, when this module is first imported (by AppProviders),
 * so the very first query already carries the token and tenant headers.
 */
// Inline literal test (not an imported flag), so production builds with the mock off drop
// this branch and the import() inside it: no mock handlers, seed data or demo accounts ship.
if (
  process.env.NEXT_PUBLIC_ENABLE_MOCK_API !== "false" &&
  process.env.NEXT_PUBLIC_ENABLE_MOCK_API !== "0"
) {
  // Loaded on the first request, not with the page.
  let mockFetch: Promise<typeof fetch> | undefined;
  apiClient.configure({
    fetch: async (input, init) => {
      mockFetch ??= import("@/mocks").then((module) => module.createAppMockFetch());
      return (await mockFetch)(input, init);
    },
  });
}
registerAuth();

// Tell the backend the UI language, so it can localize its own messages.
apiClient.use({
  onRequest: (request) => {
    if (request.headers.has("Accept-Language")) return;
    const headers = new Headers(request.headers);
    headers.set("Accept-Language", getIntlLocale());
    return new Request(request, { headers });
  },
});

// Report what points at a bug or an outage: server errors and responses that broke their
// schema. Expected failures (validation, 401/403/404, offline) are not reported.
apiClient.use({
  onError: (error, request) => {
    if (error.isServerError || error.code === API_ERROR_CODES.INVALID_RESPONSE) {
      reportError(error, {
        source: "api",
        method: request.method,
        url: request.url,
        status: error.status,
        code: error.code,
      });
    }
  },
});
