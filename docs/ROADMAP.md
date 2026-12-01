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
| 5. Reference features          | Next   |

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

## Phase 5 — Reference features (next)

- **Mock handlers** for item create/update/delete, dashboard metrics and kiosk products, registered in `src/mocks/index.ts`. Protect them with `requireMockPermission()` from the auth mock.
- **`/dashboard`**: KPI stat cards + responsive Recharts area/bar charts (shadcn Charts pattern).
- **`/items`** (`src/features/items/`, list done in phase 4): Sheet/Dialog create-edit form on the form wrappers, row actions menu, `ConfirmDialog` delete (single and bulk) with Sonner feedback, cache invalidation through `itemKeys`.
- **`/kiosk`** (`src/features/kiosk/`): touch-friendly product grid, Zustand cart (add, increment, decrement, clear), responsive order summary, optimistic checkout.
- **README**: how to add a feature module and how to connect a real backend.

## Later (not scheduled)

- Vitest suite for `api-client` and `permissions`, and a Playwright suite for the auth/RBAC flows verified in phase 3.
- `deploy/docker/Dockerfile` for the `standalone` build.
