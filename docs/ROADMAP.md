# Roadmap

Sandrone was built in five phases, followed by follow-up work picked from the list at the
end. Every step ends with `npm run check`, both builds and the end-to-end suite passing.
Design decisions behind the finished work are recorded in [ARCHITECTURE.md](ARCHITECTURE.md).

| Phase                          | Status |
| ------------------------------ | ------ |
| 1. Foundation                  | Done   |
| 2. Core library & UI kit       | Done   |
| 3. Layout shells & RBAC guards | Done   |
| 4. DataTable engine & forms    | Done   |
| 5. Reference features          | Done   |
| 6. Automated tests & CI        | Done   |
| 7. Excel & PDF export          | Done   |
| 8. Docker images               | Done   |
| 9. Dependency hygiene          | Done   |
| 10. Offline kiosk sales        | Done   |
| 11. Internationalization       | Done   |
| 12. Dashboard report export    | Done   |
| 13. Production hardening       | Done   |
| 14. Accessibility checks       | Done   |
| 15. Account recovery pages     | Done   |

## Phase 1 — Foundation (done)

- `package.json`, strict `tsconfig.json`, ESLint (Next core-web-vitals + TypeScript, `no-explicit-any`), Prettier with the Tailwind plugin.
- `src/config/env.ts` (Zod-validated env), `src/config/site.ts` (metadata, locale, currency, theme).
- `src/app/globals.css` design tokens: neutral light/dark palette, status colors, colorblind-safe chart palette, density and touch modes.
- `AppProviders`: next-themes, nuqs, TanStack Query (+ devtools), Sonner toaster.

## Phase 2 — Core library & UI kit (done)

- `src/lib/api-client.ts`, `src/lib/permissions.ts`, `src/lib/query-client.ts`, `src/lib/utils.ts`.
- `src/types/api.ts` shared API contracts.
- Hooks: `useDebounce`, `useMediaQuery`, `useKeyboardShortcut`, `useIsMobile`.
- 33 shadcn/ui primitives in `src/components/ui/` (style `radix-nova`).
- Build modes: `server` (default), `standalone`, `export`.

## Phase 3 — Layout shells & RBAC guards (done)

- **`src/features/auth/`**
  - `schemas.ts`: Zod response and form schemas; every auth type is inferred from them.
  - `store.ts`: Zustand store (user, tokens, active tenant) persisted to localStorage; tokens only in bearer mode.
  - `hooks.ts`: `useSession`, `useCan`, `useLogin`, `useLogout`, `useForgotPassword`, `useSwitchTenant`, `useCurrentUserSync` (re-reads `/users/me`).
  - `setup.ts`: plugs token injection, tenant header, refresh and session expiry into the API client.
  - `redirect.ts`: safe `?next=` handling (same-origin paths only).
  - `mock-handlers.ts`: demo accounts (admin, manager, cashier) for the mock API.
  - Components: login form (server field errors mapped onto inputs, demo account shortcuts), forgot-password form, home redirect.
- **`src/mocks/`**: in-browser mock backend (`createMockFetch`) with path params, latency and abort support. Pulled forward from phase 5 because login needs it.
- **`src/components/guards/`**: `AuthGuard`, `GuestGuard`, `PermissionGuard`, `AccessDenied`.
- **`src/config/navigation.ts`**: menu with `access` rules; drives the sidebar, breadcrumbs, command palette and the post-login home page.
- **`(auth)`**: centered layout, `/login`, `/forgot-password`.
- **`(dashboard)`**: `DashboardShell` with collapsible sidebar (state kept in localStorage, Sheet on mobile), tenant switcher (multi-tenant only), user menu with theme choice, breadcrumbs, search button, Cmd/Ctrl+K command palette.
- **`(kiosk)`**: fullscreen shell with `data-touch`, `KioskHeader` (online/offline, clock, cashier, fullscreen toggle, exit or sign out) and `KioskSplitView`.
- **App files**: `app/page.tsx` (client redirect to the user's home page), `error.tsx` (Next 16 `retry`), `global-error.tsx`, `not-found.tsx`.
- **Pages**: `/dashboard`, `/items` and `/kiosk` render their permission-guarded frame; phase 5 fills them with the reference features.
- **Shared hooks**: `usePersistedState`, `useOnlineStatus`, `useNow`, `useFullscreen`, `useIsApplePlatform`.
- **Verified** with a browser run against both `export` and `server` builds: redirects, login errors, `?next=` and open-redirect protection, per-role menus, access denied, command palette, kiosk, sign out, sidebar persistence, theme, 404, mobile drawer, and no console errors.

## Phase 4 — DataTable engine & forms (done)

- **`src/components/data-table/`** on `@tanstack/react-table` v8 + `nuqs`:
  - `useDataTableState`: page, page size, sort, search and multi-select filters in the URL (`?page=2&perPage=20&sort=-price&q=kopi&status=active,draft`); defaults stay out of the URL; changing search, filters, sort or page size returns to page 1; optional param prefix for two tables on one page.
  - `useDataTable`: server-side (`manual*`) table bound to that state; local column visibility and row selection (cleared when the visible rows change); jumps to the last page when the URL points past it.
  - `DataTable` (loading skeleton, refetch dimming, empty, no-results and error-with-retry states, `aria-sort`), `DataTableToolbar` (debounced search with Enter/Escape, faceted filters from column `meta.filterOptions`, reset, view options), `DataTableColumnHeader`, `DataTableFacetedFilter`, `DataTableViewOptions`, `DataTablePagination`, `DataTableActionBar`, `DataTableExportButton`, `DataTableSkeleton`, `getSelectColumn`.
- **`src/components/shared/`**: `PageHeader`, `EmptyState`, `ErrorState`, `StatCard` (trend with direction-aware color), `ConfirmDialog` (stays open with a spinner until an async confirm settles).
- **`src/components/form/`**: `FormField` plus `FormInputField`, `FormNumberField`, `FormTextareaField`, `FormSelectField`, `FormSwitchField`, `FormCheckboxField`; `FormRootError`; `SubmitButton`.
- **`src/lib/`**: `list-query.ts` (one query-string convention for list endpoints, plus the parser for mocks), `form.ts` (`applyServerErrors`), `export.ts` (`toCsv`, `exportCsv`, `downloadBlob`), `schemas.ts` (`paginatedSchema`, `dataSchema`). `ListParams` gained `filters`.
- **Hook**: `useDebouncedCallback` (with `cancel` and `flush`).
- **`/items` list** (pulled forward from phase 5 to exercise the engine): `src/features/items/` schemas, API + query keys, 128 seeded mock items with search/filter/sort/paging and a permission check (`requireMockPermission` in the auth mock), columns, CSV export of all matching rows or of the selection.
- Login and forgot-password forms moved to the field wrappers and `applyServerErrors`. `/dashboard` uses `PageHeader` and `EmptyState`. The `Checkbox` primitive shows a minus sign when indeterminate.
- **Verified** in a browser against `export` and `server` builds: URL sync, debounce, filters, reload, reset, sort, page size, column visibility, selection, both CSV exports, out-of-range page, empty results, form errors; phase 3 flows re-run without regressions.

## Phase 5 — Reference features (done)

- **`/items`** (`src/features/items/`): create and edit in a side sheet whose state lives in `?item=new` / `?item=<id>` (deep-linkable, closes with Back); per-row actions menu and bulk delete, both behind `ConfirmDialog`; actions shown per permission (`items.create`, `items.update`, `items.delete`); query-key factory with targeted invalidation; duplicate SKUs rejected by the server and shown on the SKU field.
- **`/kiosk`** (`src/features/kiosk/`): touch product grid with category tabs (`?category=`), stock hints, Zustand cart in sessionStorage, totals with 11% tax computed by the same function as the mock server, payment method, optimistic checkout (cart and stock update at once; rolled back with a toast if the server refuses), receipt dialog.
- **`/dashboard`** (`src/features/dashboard/`): period filter (`?range=7d|30d|90d`), four KPI tiles with change versus the previous period, daily revenue area chart and ranked category bars, each with a table view (`ChartCard`). Kiosk sales appear on the dashboard straight away.
- **Mock backend**: item CRUD and bulk delete, kiosk products, orders (about 200 days of seeded history relative to today), dashboard summary; every endpoint checks permissions with `requireMockPermission`. Helpers in `src/mocks/utils.ts` (`createRandom`, `mockValidationError`, `mockZodError`).
- **README**: adding a feature module, connecting a real backend, charts.
- **Verified** in a browser against `export` and `server` builds: create (client and server validation), edit, deep link, delete, bulk delete, cashier permissions, kiosk cart and totals, checkout and its rollback, dashboard ranges, table views and kiosk sales reaching the dashboard; phases 3 and 4 re-run without regressions.

## 6. Automated tests & CI (done)

- **Vitest** (`vitest.config.mts`, `npm test`): 66 unit tests at the time (77 after the export work) next to the code, for `api-client` (URL and body building, auth and tenant headers, error normalization, timeouts, aborts, single refresh for concurrent 401s, interceptors), `permissions`, `list-query`, `form`, `export`, `query-client` retry policy, kiosk `pricing`, the item form schema and `createMockFetch`. Part of `npm run check`.
- **Playwright** (`playwright.config.ts`, `e2e/`, `npm run test:e2e`): 35 tests run against both the `server` build and the static `export` (70 runs): auth and redirects, permissions, shell (command palette, sidebar, theme, 404, mobile drawer, kiosk shell), items table URL state and CSV exports, item CRUD, kiosk cart, checkout and rollback, dashboard. Each test fails on any console error.
- **`scripts/serve-export.mjs`** (`npm run start:export`): zero-dependency local preview of the static export, also used by the end-to-end tests.
- **GitHub Actions** (`.github/workflows/ci.yml`): check, unit tests, both builds and the end-to-end suite on every push to `master` and on pull requests; the Playwright report is uploaded as an artifact.

## 7. Excel & PDF export (done)

- **`src/lib/export.ts`**: `exportRows(format, rows, columns, options)` for CSV, Excel and PDF; `ExportColumn` gained `type` (`text`, `number`, `currency`, `date`, `datetime`) and `width`; shared helpers `formatExportValue`, `toWallClockDate`, `EXPORT_FORMAT_LABELS`.
- **`src/lib/export-xlsx.ts`** (`write-excel-file`) and **`src/lib/export-pdf.ts`** (`jspdf`, `jspdf-autotable`), loaded on demand.
- **`DataTableExportButton`** offers all three formats by default.
- **`/items`**: the toolbar exports every matching row and the bulk action bar the selection, each as CSV, Excel or PDF; the PDF subtitle lists the search, filters and row count.
- **Tests**: 11 unit tests (cell types, time zone, PDF table, sheet names, and real `.xlsx` and `.pdf` files generated in Node); the end-to-end export test downloads all three formats in both build modes.

## 8. Docker images (done)

- **`deploy/docker/Dockerfile`**: multi-stage Node.js image from the `standalone` build (`node:24-alpine`, dependencies cached by layer, non-root `node` user, port 3000, health check on `/login`).
- **`deploy/docker/Dockerfile.static`** + **`nginx.conf`**: the static export on unprivileged nginx (port 8080): trailing-slash routing, the app's 404 page, a year of caching for hashed assets, no-cache for pages, gzip, basic security headers.
- **`.dockerignore`**: no `node_modules`, build output, tests, docs or `.env` files in the build context. `NEXT_PUBLIC_*` values are build arguments.
- **CI job `docker`**: builds both images, starts them and checks pages, the `/items` → `/items/` redirect, 404s and the non-root user.
- Verified locally by running the standalone bundle the way the image does (`HOSTNAME=0.0.0.0`, `PORT`, `NODE_ENV=production`); Docker itself wasn't available on the development machine, so the images are first built by CI.

## 9. Dependency hygiene (done)

- `npm update` within the declared ranges (123 packages, lockfile only): `npm audit` went from 15 advisories (1 critical, 4 high, 10 moderate) to **0**, without any major upgrade or `--force`. One of them (`fast-uri`, via `@hookform/resolvers` → `ajv`) sat in a runtime dependency, although the app only imports the Zod resolver.
- Majors still held back (checked 2026-12-01): ESLint 10 (`eslint-plugin-react`, `-import` and `-jsx-a11y` stop at ESLint 9) and TypeScript 7 (`typescript-eslint` supports `<6.1`).
- **CI**: `npm audit --omit=dev --audit-level=high` fails the build on serious advisories in shipped code.
- **Dependabot** (`.github/dependabot.yml`): weekly npm updates grouped into one minor/patch PR, held-back majors ignored, monthly GitHub Actions updates; CI runs on every PR.

## 10. Offline kiosk sales (done)

- **Checkout without a connection**: when the browser is offline, or the server can't be reached (network error, timeout, 5xx, 429), the sale goes to a queue instead of failing; the cart stays cleared and the receipt says "Saved offline". Refusals (sold out, removed item) still roll back as before.
- **Queue** (`src/features/kiosk/offline-queue.ts`): Zustand persisted to IndexedDB through `src/lib/idb-storage.ts` (zero dependencies, memory fallback). Survives reloads and closed browsers.
- **Sync** (`useOrderQueueSync`): once the queue has loaded, when the browser comes back online and every 30 seconds while orders wait; oldest first, stopping at the first connection error; refused orders are marked with the server's reason.
- **Idempotency**: every sale carries an `Idempotency-Key`; the mock server returns the original order for a repeated key, so retries, the queue and a second kiosk tab never charge twice. `placedAt` records when the sale happened, so the dashboard counts it on the right day.
- **UI**: a status bar above the cart ("2 orders waiting to sync", "Sync now", refused orders with their reason and a Discard action).
- **Mock backend**: `createMockFetch` fails like the network when `navigator.onLine` is false, so the offline flow can be tried with the browser's offline switch.
- **Tests**: unit tests for the queue rules, the storage fallback and `createId`; end-to-end tests that sell offline, check IndexedDB, reconnect and reload.

## 11. Internationalization (done)

- **`src/lib/i18n/`**: languages (`config.ts`: `id`, `en`), typed dictionaries (`messages/en.ts`, `messages/id.ts`; `Messages` derives from English, so a missing key fails the build), translator with placeholders and `Intl.PluralRules` (`translate.ts`), framework-free language store (`store.ts`, persisted to localStorage) and React bindings (`react.tsx`: `useTranslations`, `useLocale`, `I18nProvider`). Zero dependencies; no locale routes, so it works in static exports.
- **Every UI string** moved to the dictionaries (about 270 messages): shells, guards, auth, forms, DataTable, items, kiosk, dashboard, error and 404 pages, and the shadcn primitives' built-in labels (dialog/sheet "Close", sidebar).
- **Language choice**: browser language by default; user menu, command palette and a language button on the sign-in and kiosk screens; `<html lang>` and the tab title follow.
- **Formats**: `formatCurrency`, `formatNumber`, `formatDate` use `id-ID` or `en-ID`.
- **Validation and errors**: Zod messages and the API client's own errors are message keys, translated where shown; requests send `Accept-Language`.
- **Tests**: unit tests for lookups, placeholders, plurals, key detection and that both dictionaries have the same keys and placeholders; end-to-end tests for an Indonesian browser, switching from the user menu, sign-in page and command palette, and the choice surviving a reload. The existing suite runs in English.

## 12. Dashboard report export (done)

- **`exportReport(format, sections, options)`** and **`reportSection(title, rows, columns)`** in `src/lib/export.ts`: several tables in one file. Excel gets one sheet per section (unique names, frozen header), PDF one heading and table per section, continuing across pages with repeated headers. New `percent` value type (Excel `0.0%`, PDF "12,4%").
- **Dashboard**: an **Export** button next to the period (Excel or PDF) with three sections: KPI summary against the previous period, daily revenue, sales by category with each category's share. Text and dates follow the active language; amounts stay numbers.
- PDF footers ("Page 1 of 3", "Exported …") are translated.
- **Tests**: unit tests for the report content (KPI changes, shares, both languages), multi-sheet workbooks and multi-section PDFs; an end-to-end test downloads both formats in both build modes.

## 13. Production hardening (done)

Found by a review of the finished template:

- **Mock code out of production bundles**: with `NEXT_PUBLIC_ENABLE_MOCK_API=false`, the mock backend, its seed data and the demo accounts were still in the JavaScript (verified by searching the build output). The mock is now loaded with `import()` behind an inline `process.env` test, which the bundler drops when the mock is off; the same search now finds nothing. With the mock on, it loads on the first request.
- **Security headers** in `server`/`standalone` mode (`next.config.ts`): `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`; `X-Powered-By` removed. CSP left to each project.
- **No indexing**: `robots: noindex` metadata and a `robots.txt` that disallows everything (both build modes).
- **One error reporting hook**: `reportError` / `setErrorReporter` (`src/lib/report-error.ts`), used by the error boundaries, the API client (5xx and malformed responses), queries and mutations that throw non-API errors, and IndexedDB failures.
- **Configurable auth header**: `authHeader` and `authScheme` on the API client, for backends that don't use `Authorization: Bearer`.
- **README**: "Starting a New Project" checklist, including the order to remove the reference modules in.

## 14. Accessibility checks (done)

- **`e2e/a11y.spec.ts`** (`@axe-core/playwright`): sign-in (with and without errors), dashboard, items table with a selection, item form with errors, and kiosk with a cart, each in light and dark mode, against WCAG 2.1 A and AA.
- **Fixed what it found**:
  - Status colors in light mode had too little contrast for small text: `--success` 4.35:1 → 5.11:1 on white, `--destructive` 3.99:1 → 4.87:1 on its own tint (destructive buttons).
  - Accessible names that didn't contain the visible text (WCAG 2.5.3): the language button, the header search button and the kiosk product tiles now take their name from what is shown.
  - The cart totals `<dl>` contained a separator element.
- **API client** also reads field errors from an `errorField` map (Go-style `{ status, message, errorField }` envelopes).

## 15. Account recovery pages (done)

- **`/reset-password?token=…`**: new password and confirmation; a refused or expired token shows the server's message, a weak password shows on the field; without a token the page offers a new link.
- **`/verify-email?token=…`**: verifies on load (a query, deduplicated, so a one-time token is never spent twice) and shows the outcome; open to signed-in users too, so `GuestGuard` moved from the `(auth)` layout to the guest-only pages.
- **Mock**: forgot-password "delivers" the reset link to a demo mailbox shown on the confirmation screen; reset tokens are single-use and expire after 30 minutes, and the new password works for the next sign-in; tokens starting with `mock-verify-` verify once. The mailbox is compiled out with the rest of the mock.
- **Tests**: end-to-end for the whole reset journey (including the old password failing), refused and missing tokens, one-time verification, verification while signed in; both pages in the accessibility scan.

## 16. The ayaka API contract (done)

- **`docs/API-CONTRACT.md`**: the contract the frontend expects, taken from the ayaka backend (`feat/template-hardening`): envelope, error kinds, `errorField`, pagination `meta`, auth endpoints and bodies, CORS, plus the template's optional extensions (search/sort/filter params, `code`, `permissions` and `tenants` on the user, `X-Tenant-ID`, `Idempotency-Key`, the reference module endpoints) and a checklist for a new backend. Columbina is to be aligned to it.
- **Types and schemas**: `ApiEnvelope`, `ApiStatus`, `PaginationMeta` (`totalRecords`, `totalPages`, `currentPage`, `pageSize`, `hasNext`, `hasPrevious`), `buildPaginationMeta`.
- **Auth**: login → tokens, then `GET /users/me`; rotating refresh token kept after each refresh; logout revokes the refresh token; `logoutAll`, `changePassword`, `resendVerification`; ayaka paths for forgot/reset/verify (`newPassword` mapped onto the form's `password` field). The API user (`username`, `displayName`, one `role`) is mapped by `toAuthUser`, with permissions from `src/config/roles.ts`.
- **API client**: error code from the envelope's `status` when there is no `code`.
- **Mock API**: every handler answers with the envelope (`mockSuccess` / `mockError`); auth mock with rotating, revocable refresh tokens; demo users as API users.
- **Default base URL** `http://localhost:8000/api/v1`.
- **Tests**: the auth schemas against the mock (login, `/users/me`, rotation, logout revocation, wrong credentials), `toAuthUser`, envelopes, field renaming.

## Later (not scheduled)

Nothing scheduled. Ideas: charts as images in the PDF report, scheduled email reports (needs a backend), more languages.
