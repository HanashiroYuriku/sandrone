# Roadmap

Sandrone is built in five phases. Each phase ends with `npm run check`, `npm run build` and
`npm run build:export` passing before the next one starts. Design decisions behind the
finished phases are recorded in [ARCHITECTURE.md](ARCHITECTURE.md).

| Phase                          | Status |
| ------------------------------ | ------ |
| 1. Foundation                  | Done   |
| 2. Core library & UI kit       | Done   |
| 3. Layout shells & RBAC guards | Done   |
| 4. DataTable engine & forms    | Done   |
| 5. Reference features          | Done   |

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
  - `hooks.ts`: `useSession`, `useCan`, `useLogin`, `useLogout`, `useForgotPassword`, `useSwitchTenant`, `useCurrentUserSync` (re-reads `/auth/me`).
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

## Later (not scheduled)

- Excel (.xlsx) export through a library such as `exceljs` (the export button already has the slot).
- Offline queue for kiosk sales (the online indicator exists; orders would wait in IndexedDB).
- i18n: UI strings are English, formats are `id-ID`.

- Vitest suite for `api-client` and `permissions`, and a Playwright suite for the auth/RBAC flows verified in phase 3.
- `deploy/docker/Dockerfile` for the `standalone` build.
