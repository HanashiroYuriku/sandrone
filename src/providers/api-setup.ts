import { env } from "@/config/env";
import { registerAuth } from "@/features/auth/setup";
import { apiClient } from "@/lib/api-client";
import { getIntlLocale } from "@/lib/i18n/store";
import { installMockApi } from "@/mocks";

/**
 * Wires the API client once, when this module is first imported (by AppProviders),
 * so the very first query already carries the token and tenant headers.
 */
if (env.NEXT_PUBLIC_ENABLE_MOCK_API) {
  installMockApi();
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
