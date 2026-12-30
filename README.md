# Sandrone - Next.js Frontend Template

Sandrone is a frontend base template built on Next.js (App Router) and TypeScript. It provides one scalable, strictly typed and modular foundation for several kinds of business applications:

- **Multi-tenant SaaS**: optional `X-Tenant-ID` header and tenant switcher
- **ERP**: dense data tables, CRUD flows, URL-synced filters
- **Kiosk / POS**: fullscreen, touch-friendly screens, a cart flow and sales that keep working offline
- **Admin dashboards**: KPI cards and charts

Every part of the template is plain, editable code owned by the developer: no forced SDK, no black-box abstractions.

> **Status:** all five build phases complete. See [docs/ROADMAP.md](docs/ROADMAP.md) for what was built and what may come later.
>
> **Using an AI agent?** This project includes an [AGENTS.md](AGENTS.md). Many agents read it by themselves. If yours does not, ask it: "Read AGENTS.md, then help me use this template."

## Technical Specifications

- **Framework:** [Next.js 16](https://nextjs.org/) (App Router), [React 19](https://react.dev/)
- **Language:** [TypeScript 6](https://www.typescriptlang.org/) (`strict`, `noUncheckedIndexedAccess`, no `any`)
- **Styling:** [Tailwind CSS 4](https://tailwindcss.com/) with CSS-variable design tokens
- **UI Components:** [shadcn/ui](https://ui.shadcn.com/) (Radix UI primitives, `radix-nova` style), [lucide-react](https://lucide.dev/), [next-themes](https://github.com/pacocoursey/next-themes), [Sonner](https://sonner.emilkowal.ski/), [cmdk](https://cmdk.paco.me/)
- **Data Fetching:** [TanStack Query](https://tanstack.com/query) + a zero-dependency typed `fetch` client
- **Tables:** [TanStack Table](https://tanstack.com/table) v8
- **Forms & Validation:** [React Hook Form](https://react-hook-form.com/) + [Zod 4](https://zod.dev/)
- **State Management:** [Zustand](https://zustand.docs.pmnd.rs/) (client state), [nuqs](https://nuqs.dev/) (type-safe URL search params)
- **Charts:** [Recharts](https://recharts.org/) (shadcn Charts pattern)
- **Code Quality:** ESLint 9 (Next.js core-web-vitals + TypeScript), Prettier + Tailwind plugin
- **Testing:** [Vitest](https://vitest.dev/) (unit), [Playwright](https://playwright.dev/) (end-to-end, against both server and static builds), GitHub Actions CI

## Core Features

1. **Feature-Based Modular Architecture:** Domain code lives in self-contained modules under `src/features/`, combined with Next.js route groups for the auth, dashboard and kiosk shells.
2. **Hosting-Agnostic Builds:** Three build modes (`server`, `standalone`, `export`) from one codebase. Core features never depend on server-only APIs, so the same app deploys to Vercel, Docker or a static host.
3. **Typed API Client:** A `fetch` wrapper with a normalized `ApiError` (status, code, field errors), pluggable auth (Bearer token or cookies), an optional `X-Tenant-ID` header, interceptors, timeouts, optional Zod response validation and a 401 refresh hook that refreshes the session only once for concurrent requests.
4. **Provider-Agnostic RBAC:** `resource.action` permissions with wildcards (`*`, `items.*`, `*.read`) and declarative access rules for guards and navigation.
5. **Validated Environment:** All environment variables are parsed with Zod at build time; an invalid value fails the build.
6. **Design Tokens:** A neutral light/dark palette, status colors, a colorblind-safe chart palette, and density (`data-density`) and touch (`data-touch`) modes for ERP tables and kiosk screens.
7. **Query Conventions:** Toast feedback through typed React Query `meta`, and no retries for client errors (4xx) or mutations.
8. **Server-Side DataTable:** Pagination, sorting, debounced search and multi-select filters kept in the URL (bookmarkable, back-button friendly), column visibility, row selection with a bulk action bar, and export to CSV, Excel and PDF.
9. **Form Pattern:** One Zod schema for form state and request payload, field wrappers for React Hook Form, server validation errors mapped back onto the fields.
10. **Reference Modules:** A KPI dashboard with charts, an items CRUD module, and a touch kiosk with a cart, optimistic checkout and an offline sales queue, all running on the in-browser mock API so you can try every flow before a backend exists.
11. **Tested in Every Build Mode:** Unit tests for the core library and an end-to-end suite that runs every user flow against both the server build and the static export, on every push.
12. **Two Languages, Typed:** Bahasa Indonesia and English with a language menu, browser-language detection, plural rules, locale-aware number and date formats, and a compile-time check that every language has every message. Works in static exports (no locale routes).

## Project Structure

```text
sandrone/
├── .github/workflows/ci.yml # Check, unit tests, both builds and end-to-end tests on every push
├── deploy/                  # Docker images (Node.js and nginx) and optional host config (IIS)
├── docs/
│   ├── API-CONTRACT.md      # The HTTP contract a backend implements
│   ├── ARCHITECTURE.md      # Design decisions and known pitfalls
│   └── ROADMAP.md           # Phase status and planned work
├── e2e/                     # Playwright end-to-end tests (fixtures.ts + one spec per area)
├── scripts/
│   ├── build.mjs            # Cross-platform build for each BUILD_OUTPUT mode
│   └── serve-export.mjs     # Local preview of the static export (also used by the e2e tests)
├── src/
│   ├── app/                 # Routes. Layouts and pages are Server Components by default
│   │   ├── (auth)/          # Centered layout: /login, /forgot-password, /reset-password, /verify-email
│   │   ├── (dashboard)/     # ERP/SaaS shell: sidebar, topbar, breadcrumbs, Cmd+K (/dashboard, /items)
│   │   ├── (kiosk)/         # Fullscreen, touch-friendly shell (/kiosk)
│   │   ├── error.tsx        # Error boundary; global-error.tsx and not-found.tsx alongside
│   │   ├── globals.css      # Design tokens, density/touch modes, custom utilities
│   │   ├── layout.tsx       # Root layout with AppProviders
│   │   └── page.tsx         # Sends "/" to the user's first allowed page, or to login
│   ├── components/
│   │   ├── ui/              # shadcn/ui primitives (edit them directly)
│   │   ├── data-table/      # TanStack Table engine: URL state, toolbar, filters, pagination, export
│   │   ├── form/            # React Hook Form field wrappers, FormRootError, SubmitButton
│   │   ├── layout/          # Dashboard/kiosk shells, sidebar, topbar, command palette
│   │   ├── guards/          # AuthGuard, GuestGuard, PermissionGuard, AccessDenied
│   │   └── shared/          # ChartCard, ConfirmDialog, EmptyState, ErrorState, PageHeader, StatCard
│   ├── config/              # env.ts (Zod-validated env), site.ts, navigation.ts (menu + access rules)
│   ├── features/
│   │   ├── auth/            # Session store, login/logout hooks, API, schemas, forms, mock handlers
│   │   ├── dashboard/       # KPI tiles, revenue and category charts, period filter, report export
│   │   ├── items/           # CRUD: data table, create/edit sheet, delete, bulk delete, exports
│   │   └── kiosk/           # Touch product grid, cart, optimistic checkout, offline queue (IndexedDB)
│   ├── hooks/               # useDebounce, useMediaQuery, useKeyboardShortcut, usePersistedState, ...
│   ├── lib/                 # api-client, permissions, query-client, i18n/, list-query, form, export, utils
│   ├── mocks/               # In-browser mock backend (NEXT_PUBLIC_ENABLE_MOCK_API=true) and its helpers
│   ├── providers/           # AppProviders: theme, nuqs, React Query, tooltips, toaster, API setup
│   └── types/               # Shared API contracts: PaginatedResponse<T>, ListParams, ...
├── .env.example             # Environment variables template
├── AGENTS.md                # Guide for AI agents (CLAUDE.md points to it)
├── components.json          # shadcn/ui CLI configuration
├── next.config.ts           # Build mode switch (BUILD_OUTPUT)
└── package.json
```

## Getting Started

### 1. Requirements

- [Node.js](https://nodejs.org/) 20.9 or newer (latest LTS recommended)
- npm

### 2. Install Dependencies

```bash
git clone https://github.com/HanashiroYuriku/sandrone.git
cd sandrone
npm install
```

### 3. Environment Configuration

Copy `.env.example` to `.env.local` and adjust the values:

```bash
cp .env.example .env.local   # Windows (cmd): copy .env.example .env.local
```

| Variable                        | Default                        | Description                                                             |
| ------------------------------- | ------------------------------ | ----------------------------------------------------------------------- |
| `BUILD_OUTPUT`                  | `server`                       | Build mode: `server`, `standalone` or `export`                          |
| `NEXT_PUBLIC_APP_URL`           | `http://localhost:3000`        | Public URL of the frontend                                              |
| `NEXT_PUBLIC_API_BASE_URL`      | `http://localhost:8000/api/v1` | Backend base URL (absolute URL or a same-origin path such as `/api/v1`) |
| `NEXT_PUBLIC_AUTH_MODE`         | `bearer`                       | `bearer` (Authorization header) or `cookie` (`credentials: "include"`)  |
| `NEXT_PUBLIC_ENABLE_MOCK_API`   | `true`                         | Serve the reference features from the in-browser mock API               |
| `NEXT_PUBLIC_MULTI_TENANT`      | `false`                        | Send the `X-Tenant-ID` header and show the tenant switcher              |
| `NEXT_PUBLIC_DEFAULT_TENANT_ID` | —                              | Default tenant id                                                       |

(Note: `NEXT_PUBLIC_*` values are inlined into the browser bundle at build time. They are public, so never put secrets in them.)

To add a variable, update three places: `.env.example`, `schema` and `runtimeEnv` in `src/config/env.ts`. Reference it literally (`process.env.NEXT_PUBLIC_X`) so Next.js can inline it.

### 4. Run the Development Server

```bash
npm run dev
```

Open `http://localhost:3000`. With the mock API on (the default), sign in with one of the demo accounts; the login page also offers them as one-click buttons. The password for every account is `password`.

| Name             | Account                   | Role    | Can open                      |
| ---------------- | ------------------------- | ------- | ----------------------------- |
| Hanashiro Yuriku | `admin@seleniasync.com`   | admin   | Everything (`*`), two tenants |
| Yuriku           | `manager@seleniasync.com` | manager | Dashboard, Items, Kiosk       |
| Riku             | `cashier@seleniasync.com` | cashier | Items (read-only), Kiosk      |

The mock data (128 items and about 200 days of sales) lives in the browser tab's memory: create, edit, delete and kiosk sales show up across pages, and a full page reload brings back the original data. Set `NEXT_PUBLIC_ENABLE_MOCK_API=false` to use your real backend instead (see [Connecting a Real Backend](#connecting-a-real-backend)).

## Starting a New Project

Sandrone is meant to be copied and made your own. A checklist for turning it into a real project:

**1. Identity**

- `package.json`: `name`, `description`, `author`, `version`.
- `src/config/site.ts`: name, description, default language, currency, time zone.
- `src/components/layout/brand.tsx`: logo and name in the sidebar, sign-in page and kiosk.
- `LICENSE`, and this README (keep or replace the Credits section).

**2. Backend**

- Copy `.env.example` to `.env.local`; set `NEXT_PUBLIC_API_BASE_URL` and `NEXT_PUBLIC_ENABLE_MOCK_API=false` (see [Connecting a Real Backend](#connecting-a-real-backend)).
- Auth: match `src/features/auth/schemas.ts` and `api.ts` to your login, refresh and "me" endpoints. Tokens are opaque strings (JWT or not); if your backend reads them from another header or scheme, set `authHeader` / `authScheme` where `apiClient` is created in `src/lib/api-client.ts`.
- Permissions: use your backend's `resource.action` names in `src/config/navigation.ts` and in the pages' `PermissionGuard`s.

**3. The reference modules** (`items`, `kiosk`, `dashboard`): keep the ones that fit, adapt them or delete them. They depend on each other, so delete in this order:

| To remove   | Delete                                                      | Then edit                                                                                                       |
| ----------- | ----------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `dashboard` | `src/features/dashboard/`, `src/app/(dashboard)/dashboard/` | `src/features/kiosk/hooks.ts` (drop the `dashboardKeys` invalidation)                                           |
| `kiosk`     | `src/features/kiosk/`, `src/app/(kiosk)/`                   | `src/features/dashboard/mock-handlers.ts` reads kiosk orders: remove `dashboard` first, or give it its own data |
| `items`     | `src/features/items/`, `src/app/(dashboard)/items/`         | `kiosk` and `dashboard` use its categories and data: remove them first, or replace those types                  |

For each removed module, also remove its entry in `src/config/navigation.ts`, its handlers in `src/mocks/index.ts`, its message group in `src/lib/i18n/messages/en.ts` and `id.ts` (`npm run check` points at leftovers), and its end-to-end specs in `e2e/`.

**4. Demo data**

- Demo accounts live in `src/features/auth/mock-handlers.ts`. With `NEXT_PUBLIC_ENABLE_MOCK_API=false` neither they nor any mock code is in the production bundle; keep the mock for local development or delete `src/mocks/` and the `*/mock-handlers.ts` files.

**5. Deployment and housekeeping**

- Pick a build mode ([Build Modes](#build-modes)); delete `deploy/iis/` or `deploy/docker/` if unused.
- Public site? Remove the `robots` metadata in `src/app/layout.tsx` and `src/app/robots.ts` (the template asks search engines to stay away).
- Error tracking: plug your tracker into `setErrorReporter` (`src/lib/report-error.ts`).
- Security headers: add a Content-Security-Policy for your domains in `next.config.ts`.
- CI: the workflow runs on `master`; change the branch in `.github/workflows/ci.yml` if yours differs.
- `docs/ROADMAP.md` describes how the template was built: replace it with your project's plan. Keep `docs/ARCHITECTURE.md` for the decisions you inherit.

## Build Modes

The build target is chosen with `BUILD_OUTPUT` (environment variable or `.env.local`):

| Mode               | Output                                                    | Use for                                       |
| ------------------ | --------------------------------------------------------- | --------------------------------------------- |
| `server` (default) | Regular Next.js server (`next start`)                     | Vercel, Netlify, Railway, any Node.js host    |
| `standalone`       | Self-contained server in `.next/standalone`, minimal deps | Docker images, VPS, self-hosting              |
| `export`           | Static HTML/JS in `out/`, no Node.js server               | Nginx, S3/CloudFront, GitHub Pages, IIS, CDNs |

Core template features run in **every** mode: auth/RBAC guards run on the client (the backend must still enforce access), only `NEXT_PUBLIC_*` variables are read in the browser, and lists use query params instead of dynamic route segments. Projects built as `server` or `standalone` are free to add server-only features (`proxy.ts`, Route Handlers, Server Actions, request-time rendering). See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

### Deployment

| Target                     | Steps                                                                                                                                      |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| **Vercel / Next.js host**  | Connect the repository; the platform runs `npm run build`. Set the `NEXT_PUBLIC_*` variables in its dashboard.                             |
| **Node.js server**         | `npm run build`, then `npm start` (set the port with `PORT`).                                                                              |
| **Docker**                 | `docker build -f deploy/docker/Dockerfile -t sandrone .` then `docker run -p 3000:3000 sandrone` (see [Docker](#docker)).                  |
| **Self-hosting (Node.js)** | `npm run build:standalone`, copy `.next/standalone` to the server, run `node server.js`.                                                   |
| **Static hosting**         | `npm run build:export` (not a plain `next build`, see [ARCHITECTURE](docs/ARCHITECTURE.md#known-pitfalls)), upload the contents of `out/`. |

The [deploy/](deploy/) folder holds optional host-specific config, such as [deploy/iis/web.config](deploy/iis/web.config) (copy it into `out/` when hosting a static export on IIS). Delete what you don't need.

### Docker

Two images, both built from the repository root:

| Image          | Dockerfile                                                         | Serves                                                                | Port |
| -------------- | ------------------------------------------------------------------ | --------------------------------------------------------------------- | ---- |
| Node.js server | [deploy/docker/Dockerfile](deploy/docker/Dockerfile)               | the `standalone` build with `node server.js`                          | 3000 |
| Static         | [deploy/docker/Dockerfile.static](deploy/docker/Dockerfile.static) | the static export with nginx ([nginx.conf](deploy/docker/nginx.conf)) | 8080 |

```bash
docker build -f deploy/docker/Dockerfile -t sandrone \
  --build-arg NEXT_PUBLIC_API_BASE_URL=https://api.example.com \
  --build-arg NEXT_PUBLIC_ENABLE_MOCK_API=false .
docker run -p 3000:3000 sandrone
```

`NEXT_PUBLIC_*` values are inlined into the browser bundle at build time, so they are build arguments (`.env` files are kept out of the image by `.dockerignore`), and each environment needs its own image. Both images run as a non-root user and have a health check. CI builds both and smoke-tests them on every push.

## Scripts

| Command                                                 | Description                                  |
| ------------------------------------------------------- | -------------------------------------------- |
| `npm run dev`                                           | Development server                           |
| `npm run build` → `npm start`                           | Build and run, using the `BUILD_OUTPUT` mode |
| `npm run build:standalone` → `npm run start:standalone` | Self-contained server build                  |
| `npm run build:export`                                  | Static export to `out/`                      |
| `npm run start:export`                                  | Preview the static export locally            |
| `npm run check`                                         | Typecheck + lint + format check + unit tests |
| `npm test` / `npm run test:watch`                       | Unit tests (Vitest)                          |
| `npm run test:coverage`                                 | Unit tests with a coverage report            |
| `npm run test:e2e` / `npm run test:e2e:ui`              | End-to-end tests (Playwright)                |
| `npm run test:e2e:edge`                                 | End-to-end tests in the installed Edge       |
| `npm run typecheck`                                     | `next typegen` + `tsc --noEmit`              |
| `npm run lint` / `npm run lint:fix`                     | ESLint                                       |
| `npm run format` / `npm run format:check`               | Prettier                                     |

## Usage Examples

### API Client

```ts
import { apiClient, ApiError } from "@/lib/api-client";

// Validate the response at runtime with any schema that has `parse` (e.g. Zod)
const item = await apiClient.get("/items/1", { schema: itemSchema });

try {
  await apiClient.post("/items", payload);
} catch (error) {
  if (ApiError.is(error) && error.isValidationError) {
    console.error(error.fieldErrors); // { name: ["Required"], ... }
  }
}
```

Auth and tenancy plug in from the outside, so the client never depends on an auth provider:

```ts
apiClient.configure({
  getAccessToken: () => session.accessToken,
  refreshSession: async () => refreshTokens(), // return true to retry the failed request
  onSessionExpired: () => router.replace("/login"),
  getTenantId: () => tenantStore.getState().tenantId,
});
```

### Permissions (RBAC)

Permissions use the `resource.action` format. Granted permissions may use wildcards (`*`, `items.*`, `*.read`).

```ts
import { canAccess, hasPermission } from "@/lib/permissions";

hasPermission(user, "items.delete");
canAccess(user, { anyPermission: ["items.update", "items.delete"], roles: ["admin"] });
```

In components, use the guards and hooks built on top of it:

```tsx
import { AccessDenied } from "@/components/guards/access-denied";
import { PermissionGuard } from "@/components/guards/permission-guard";
import { useCan } from "@/features/auth/hooks";

// Guard a whole page (hiding the menu entry alone doesn't stop direct URLs)
<PermissionGuard permission="reports.read" fallback={<AccessDenied />}>
  <ReportsView />
</PermissionGuard>

// Hide a single control
<PermissionGuard permission="items.create">
  <Button>New item</Button>
</PermissionGuard>

// Or branch in code
const canDelete = useCan({ permission: "items.delete" });
```

To add a page to the menu, add an entry with an `access` rule to `src/config/navigation.ts`; the sidebar, breadcrumbs, command palette and post-login redirect pick it up.

### Query Feedback

Declare toast messages on the query or mutation instead of repeating try/catch blocks:

```ts
useMutation({
  mutationFn: createItem,
  meta: { successMessage: "Item saved", errorMessage: "Could not save the item" },
});
```

### Data Tables

A list page is three hooks and one component. State (page, page size, sort, search, filters) lives in the URL, e.g. `/items?page=2&sort=-price&q=kopi&status=active,draft`:

```tsx
const state = useDataTableState({
  filterKeys: ["status"],
  defaultSort: [{ id: "updatedAt", desc: true }],
});
const query = useQuery(itemQueries.list(state.params)); // params → ?page=&pageSize=&search=&sort=&status=
const table = useDataTable({
  columns,
  data: query.data?.data ?? [],
  rowCount: query.data?.meta.totalRecords ?? 0,
  state,
  getRowId: (row) => row.id,
  enableRowSelection: true,
});

<DataTable
  table={table}
  isLoading={query.isPending}
  isFetching={query.isFetching}
  toolbar={<DataTableToolbar table={table} state={state} />}
  actionBar={
    <DataTableActionBar table={table}>{(rows) => <BulkActions rows={rows} />}</DataTableActionBar>
  }
/>;
```

Columns opt in through `meta`: `label` (menus), `filterOptions` (turns the column into a faceted filter) and `className` (e.g. `text-right`). The query-string convention lives in `src/lib/list-query.ts`; change it there to match your backend. See `src/features/items/` for a full example.

### Export (CSV, Excel, PDF)

Describe the columns once; `type` keeps numbers and dates real in Excel and formats them in the PDF:

```ts
const columns: ExportColumn<Item>[] = [
  { header: "Name", value: (item) => item.name, width: 32 },
  { header: "Price", value: (item) => item.price, type: "currency" },
  { header: "Updated at", value: (item) => item.updatedAt, type: "datetime" },
];

<DataTableExportButton
  onExport={(format) => exportRows(format, rows, columns, { filename: "items", title: "Items" })}
/>
```

`DataTableExportButton` offers CSV, Excel and PDF by default (pass `formats` to limit them). Excel files keep amounts as numbers with an `Rp` format and dates as Excel dates in the site's time zone; PDFs are A4 tables with the header repeated on every page and page numbers. Everything is generated in the browser, so it also works in a static export, and the Excel and PDF libraries load only when someone exports.

For a report made of several tables, build a section per table and export them together: an Excel workbook gets one sheet per section, a PDF one heading and table per section. The dashboard's **Export** button works this way (`src/features/dashboard/report.ts`):

```ts
await exportReport(
  "xlsx",
  [
    reportSection(t("dashboard.export.summary"), kpiRows, kpiColumns),
    reportSection(t("dashboard.revenueChart.table"), daily, dailyColumns),
  ],
  { filename: "dashboard-30d", title: t("dashboard.export.title") },
);
```

### Forms

The Zod schema types the form and the request payload. `applyServerErrors` puts the backend's field errors on the fields and anything else in `FormRootError`:

```tsx
const form = useForm<ItemFormValues>({ resolver: zodResolver(itemFormSchema), defaultValues });
const onSubmit = (values: ItemFormValues) =>
  save.mutate(values, { onError: (error) => applyServerErrors(error, form.setError) });

<form onSubmit={form.handleSubmit(onSubmit)}>
  <FormRootError errors={form.formState.errors} />
  <FormInputField control={form.control} name="name" label="Name" disabled={save.isPending} />
  <FormNumberField control={form.control} name="price" label="Price" disabled={save.isPending} />
  <SubmitButton pending={save.isPending}>Save</SubmitButton>
</form>;
```

Destructive actions go through `ConfirmDialog`: pass `onConfirm={() => remove.mutateAsync(id)}` and it stays open with a spinner until the request settles.

### Charts

Charts use the shadcn `ChartContainer` around Recharts, colored with the `--chart-1` … `--chart-5` tokens. Wrap each chart in `ChartCard`, which adds a "Chart / Table" switch: every chart has a table twin, so values never depend on hovering. See `src/features/dashboard/components/` for an area chart and a ranked bar chart.

### Languages (i18n)

UI text lives in typed dictionaries: [src/lib/i18n/messages/en.ts](src/lib/i18n/messages/en.ts) (the reference) and [id.ts](src/lib/i18n/messages/id.ts). The UI starts in the browser's language (falling back to `siteConfig.defaultLocale`), and users can switch in the user menu, the command palette, or the language button on the sign-in and kiosk screens; the choice is remembered on the device.

```tsx
const { t } = useTranslations();
t("items.title"); // "Items" / "Barang"
t("items.delete.oneTitle", { name }); // placeholders
t("items.count", { count: 3 }); // "3 items" / "3 barang" (plural rules)
```

- **Keys are type-checked**: a typo or a key missing from `id.ts` fails `npm run check`.
- **Zod messages are keys** (`z.email("validation.email")`); the form wrappers translate them. Messages from the server are shown as sent, and every request carries `Accept-Language` so the backend can localize them.
- **Formats follow the language**: `formatCurrency`, `formatDate` and friends use `id-ID` or `en-ID` (English words, Indonesian number and date style).
- **Add a language**: add its code to `LOCALES` and `LOCALE_INFO` in [src/lib/i18n/config.ts](src/lib/i18n/config.ts), copy `en.ts` to `<code>.ts` and translate it (the compiler lists what's missing), and register it in [messages/index.ts](src/lib/i18n/messages/index.ts).
- **Outside React** (toasts in callbacks, non-component code), use `translate(key, params)` from `@/lib/i18n/translate`.

### Density and Touch Modes

```tsx
<section data-density="compact">{/* tables inside become denser */}</section>
<main data-touch>{/* larger hit targets for kiosk screens */}</main>
```

## Adding a Feature Module

Every feature follows the same layout. Copy `src/features/items/` as a starting point:

| File               | Holds                                                                                                  |
| ------------------ | ------------------------------------------------------------------------------------------------------ |
| `schemas.ts`       | Zod schemas for responses and forms; every type is inferred from them                                  |
| `api.ts`           | Endpoint functions (`itemsApi`), the query-key factory (`itemKeys`) and `queryOptions` (`itemQueries`) |
| `hooks.ts`         | Mutations with toast `meta` and cache invalidation                                                     |
| `components/`      | The feature's UI                                                                                       |
| `mock-handlers.ts` | Mock endpoints, registered in `src/mocks/index.ts`                                                     |

Then wire it into the app:

1. Add a page under the right route group, e.g. `src/app/(dashboard)/orders/page.tsx`, wrapped in `<PermissionGuard permission="orders.read" fallback={<AccessDenied />}>`. Wrap components that read URL params (tables, sheets, filters) in `<Suspense>`.
2. Add the menu entry, with an `access` rule, to `src/config/navigation.ts`. The sidebar, breadcrumbs, command palette and post-login redirect use it.
3. Grant the new permissions (`orders.read`, `orders.create`, …) to roles on your backend, and to the same roles in `src/config/roles.ts` (the demo users get them from there).

Features may import each other's `api.ts`, `schemas.ts` and query keys (the kiosk invalidates `itemKeys` after a sale); `src/lib/` never imports from `src/features/`.

## Connecting a Real Backend

The frontend speaks one contract, written down in **[docs/API-CONTRACT.md](docs/API-CONTRACT.md)**: the response envelope, error kinds, pagination, auth endpoints and the template's optional extensions. It is the contract of the ayaka reference backend; a backend that follows it needs no frontend changes.

1. **Point the client at it:** set `NEXT_PUBLIC_API_BASE_URL`, and `NEXT_PUBLIC_ENABLE_MOCK_API=false`.
2. **Pick the auth mode:** `NEXT_PUBLIC_AUTH_MODE=cookie` if the backend sets httpOnly session cookies (recommended; allow the frontend origin with credentials in its CORS settings), or `bearer` for tokens in the `Authorization` header.
3. **Roles to permissions:** the API sends one `role` per user; `src/config/roles.ts` says what each role may do in the UI. Keep it in step with the backend's own checks, or have the backend send `permissions` on the user, which then win.
4. **Emails:** point the links in reset and verification emails at `/reset-password?token=…` and `/verify-email?token=…`.
5. **A backend with another contract:** change it at the edges only: the auth endpoints in `src/features/auth/api.ts` and `schemas.ts` (`toAuthUser` maps the user), the list params in `src/lib/list-query.ts`, the envelope schemas in `src/lib/schemas.ts` and error parsing in `normalizeErrorBody` (`src/lib/api-client.ts`, which already accepts `errorField` maps and `errors` as a map or a `[{ field, message }]` list).
6. **Multi-tenant:** set `NEXT_PUBLIC_MULTI_TENANT=true`; every request then sends `X-Tenant-ID` with the tenant chosen in the switcher.
7. **Orders (kiosk):** `POST /orders` should honour the `Idempotency-Key` header (return the first order for a repeated key, so a retried or queued sale is never charged twice) and may accept `placedAt`, the time of a sale sent late from the offline queue.
8. **Enforce access on the server.** The guards only shape the UI; every endpoint must check the caller's permissions itself, as the mock handlers do with `requireMockPermission`.

Each feature's endpoints live in its `api.ts`, and responses are validated by its Zod schemas, so a mismatch shows up as a clear `INVALID_RESPONSE` error instead of a broken screen.

## Testing

- **Unit tests (Vitest)** sit next to the code they test (`src/lib/api-client.test.ts`) and cover framework-free code: the API client, permissions, list query, forms, CSV, Excel and PDF export, pricing, schemas and the mock backend. They run in Node in about a second, as part of `npm run check`.
- **End-to-end tests (Playwright)** in `e2e/` drive the real app in a browser against production builds, once for the `server` build and once for the static `export`, because core features must work in both. Every test also fails on any console error, and `e2e/a11y.spec.ts` scans the main screens with [axe-core](https://github.com/dequelabs/axe-core) for WCAG 2.1 A/AA problems (contrast, names, roles, ARIA) in light and dark mode.

```bash
npx playwright install chromium        # once
npm run build:export && npm run build  # both builds; the export first
npm run test:e2e                       # both modes
npm run test:e2e -- --project=export   # one mode
```

No download needed on Windows: `npm run test:e2e:edge` uses the installed Microsoft Edge (extra arguments work the same, e.g. `npm run test:e2e:edge -- --project=export`). For another installed browser, set `PW_CHANNEL` (e.g. `chrome`). The demo data resets with every page load, so tests that need changed data (a sale reaching the dashboard) move between pages with in-app links, not `page.goto`.

**CI** (`.github/workflows/ci.yml`) runs all of it on every push to `master` and on pull requests, audits the production dependencies, builds and smoke-tests the Docker images, and uploads the Playwright report when a test fails. **Dependabot** opens a weekly pull request with minor and patch updates, which CI then verifies.

## Development Protocol

- **Server Components by default.** Push `"use client"` down to the interactive leaf components.
- **No `any`.** ESLint reports it as an error.
- **Forms** share one Zod schema between form state and the API payload type, and disable submit while a request is pending.
- **`src/components/ui/` is editable.** Change the primitives directly instead of wrapping them in extra layers.
- **Adding shadcn components:** `npx shadcn@latest add <component>`. Don't overwrite `ui/sonner.tsx`, and review the `package.json` diff afterwards (see [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)).
- **Import `cn` from `@/lib/utils`.** Components generated by the shadcn CLI import it from the `cn` package directly, which is the same implementation.

### Pre-Push Checklist

Before committing and pushing, run the verification suite locally:

```bash
# 1. Typecheck, lint, check formatting and run the unit tests
npm run check

# 2. Build both modes (the export first: the server build must be the last one)
npm run build:export
npm run build

# 3. Run the end-to-end tests against both builds
npm run test:e2e
```

CI runs the same steps, so a push that passes locally passes there.

## Credits & Acknowledgements

- **Hanashiro Yuriku | Dionisius Geovanni Caesario**
- **Claude Code** - _AI Pair Programmer_
  Implemented the template's foundation, core library and UI integration under the author's direction, verifying every phase with type checks, linting and builds.
- **Gemini** - _AI Pair Programmer_
  Served as a technical consultant and coding assistant, providing architectural insights and collaborative debugging throughout the development journey.
- **Yuriku & Agents** - _Personal AI team, powered by Claude_
  Tokiha (Application Maintainer): checks this README against the shared format, and its entry in the shared project list.

  **Disclaimer:** _The name Sandrone used in this template is inspired by a character from Genshin Impact. This project is open-source, purely for personal/educational purposes, and is not affiliated with, endorsed, or sponsored by HoYoverse/Cognosphere._
