import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

/**
 * Unit tests for framework-free code (src/lib, pricing, schemas, mocks). They run in
 * Node: no DOM, no React. UI flows are covered by the Playwright suite in e2e/.
 */
export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    include: ["src/**/*.test.ts"],
    environment: "node",
    restoreMocks: true,
    unstubGlobals: true,
    coverage: {
      provider: "v8",
      include: ["src/lib/**", "src/features/*/pricing.ts", "src/mocks/**"],
      reporter: ["text", "html"],
    },
  },
});
