import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end tests against real production builds, once per build mode, because core
 * features must work in all of them:
 *
 * - `server`: `next start` on .next/ (from `npm run build`)
 * - `export`: the static files in out/ (from `npm run build:export`)
 *
 * Build both first: `npm run build:export && npm run build`, then `npm run test:e2e`.
 * Run one mode with `npm run test:e2e -- --project=server`.
 *
 * Browser: Playwright's Chromium (`npx playwright install chromium`, once). Or use an
 * installed browser: `npm run test:e2e:edge`, or set `PW_CHANNEL` (e.g. `chrome`).
 */

const SERVER_PORT = 3100;
const EXPORT_PORT = 3200;
const isCI = Boolean(process.env.CI);

/**
 * `PW_CHANNEL` picks an installed browser. `npm run test:e2e:edge` uses Microsoft Edge
 * without setting it: npm names the running script in `npm_lifecycle_event`, which works
 * the same in every shell (no cross-env needed).
 */
const channel =
  process.env.PW_CHANNEL ||
  (process.env.npm_lifecycle_event === "test:e2e:edge" ? "msedge" : undefined);

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  // Each test drives a full app in a browser; too many at once starve the CPU and time out.
  workers: isCI ? 2 : "50%",
  reporter: isCI ? [["github"], ["html", { open: "never" }]] : [["list"]],
  timeout: 30_000,
  expect: { timeout: 8_000 },
  use: {
    channel,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    locale: "en-US",
    timezoneId: "Asia/Jakarta",
  },
  projects: [
    {
      name: "server",
      use: { ...devices["Desktop Chrome"], baseURL: `http://localhost:${SERVER_PORT}` },
    },
    {
      name: "export",
      use: { ...devices["Desktop Chrome"], baseURL: `http://localhost:${EXPORT_PORT}` },
    },
  ],
  webServer: [
    {
      command: `npm run start -- --port ${SERVER_PORT}`,
      url: `http://localhost:${SERVER_PORT}/login`,
      reuseExistingServer: !isCI,
      timeout: 60_000,
    },
    {
      command: `node scripts/serve-export.mjs ${EXPORT_PORT}`,
      url: `http://localhost:${EXPORT_PORT}/login/`,
      reuseExistingServer: !isCI,
      timeout: 30_000,
    },
  ],
});
