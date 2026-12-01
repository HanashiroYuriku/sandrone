import { env } from "@/config/env";
import { authMockHandlers } from "@/features/auth/mock-handlers";
import { dashboardMockHandlers } from "@/features/dashboard/mock-handlers";
import { itemMockHandlers } from "@/features/items/mock-handlers";
import { kioskMockHandlers } from "@/features/kiosk/mock-handlers";
import { createMockFetch, type MockHandler } from "@/mocks/mock-fetch";

/** Every feature's mock endpoints. Add a feature's handlers here to mock it. */
const handlers: MockHandler[] = [
  ...authMockHandlers,
  ...itemMockHandlers,
  ...kioskMockHandlers,
  ...dashboardMockHandlers,
];

/**
 * The `fetch` that answers from the in-browser mock backend. Loaded with `import()` by
 * src/providers/api-setup.ts only when the mock API is on.
 */
export function createAppMockFetch(): typeof fetch {
  return createMockFetch({ baseUrl: env.NEXT_PUBLIC_API_BASE_URL, handlers });
}
