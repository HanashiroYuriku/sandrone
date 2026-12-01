# Architecture notes

Decisions behind the template, and the known pitfalls of its dependencies. Read this before
changing anything in `src/lib/`, the build setup or the dependency versions.

## Decisions

### 1. Hosting-agnostic: core features run in every build mode

The template builds as a Next.js server (`server`, default), a self-contained server
(`standalone`) or static files (`export`). One codebase serves all three, so core features
must avoid anything a static export cannot run:

- **Auth and RBAC guards run on the client.** They only decide what the UI shows; the backend
  must enforce access on every endpoint. The default auth mode is `bearer`, with the token in
  the browser, which a server-side `proxy.ts` couldn't read anyway.
- **Only `NEXT_PUBLIC_*` variables are read in the browser.** They are inlined at build time,
  so they are public, and each environment (staging, production) needs its own build.
- **Lists and details use query params** (`/items?id=5`, via `nuqs`), not dynamic segments
  (`/items/[id]`), which a static export can only build with `generateStaticParams`.
- **No `proxy.ts`, Route Handlers or Server Actions in core features.** Projects that ship
  as `server`/`standalone` may add them; note that `proxy.ts` makes `export` builds fail.
- **The mock API runs in the browser**, plugged in with `apiClient.configure({ fetch: mockFetch })`,
  not as Route Handlers.

### 2. npm

The repository uses `package-lock.json`; switching to pnpm or bun only needs a new lockfile.

### 3. Pinned below the latest major on purpose

| Package                 | Pinned    | Why                                                                                                |
| ----------------------- | --------- | -------------------------------------------------------------------------------------------------- |
| `typescript`            | `~6.0.3`  | `typescript-eslint` (used by `eslint-config-next`) supports TypeScript `<6.1`; TypeScript 7 fails. |
| `eslint`                | `^9`      | `eslint-plugin-react`, `-import` and `-jsx-a11y` don't support ESLint 10 yet.                      |
| `@tanstack/react-table` | `^8.21.3` | v9 (stable since Aug 2026) has a different API; the shadcn DataTable pattern targets v8.           |

Last checked on 2026-12-01; Dependabot (`.github/dependabot.yml`) ignores these majors, so
lift the pin here and there together once the plugins catch up.

### 4. `cn` package instead of `clsx` + `tailwind-merge`

shadcn's `cn` package is a drop-in replacement for both, and the shadcn CLI now generates
components that import it directly (`from "cn"`). App code imports `cn` from `@/lib/utils`,
which re-exports it, so the implementation can be swapped in one place.

### 5. The API client knows nothing about auth

`src/lib/` never imports from `src/features/`. The auth feature plugs into the client with
`apiClient.configure({ getAccessToken, refreshSession, onSessionExpired, getTenantId })`,
so the auth provider can be replaced without touching the API layer.

### 6. Toasts through React Query `meta`

Queries and mutations declare `meta: { successMessage, errorMessage }`; the query cache shows
the toast. The `meta` shape is typed through React Query's `Register` interface. 401 errors
never toast, because the API client handles session expiry once.

### 7. Chart palette

`--chart-1` … `--chart-5` come from a validated colorblind-safe categorical palette, in fixed
order (blue, orange, aqua, yellow, magenta), with separate steps for dark mode. Keep the
order, and never use the status colors (`success`, `warning`, `destructive`) as chart series.

### 8. Density and touch modes through data attributes

`data-density="compact|comfortable"` and `data-touch` set CSS variables (`--density-*`,
`--touch-target`) on any container. The `Table` primitive already reads them.

### 9. Locale defaults

`id-ID`, `IDR` and `Asia/Jakarta`, set once in `src/config/site.ts`.

### 10. Client-side session and guards

- **Session storage.** The auth store persists the user, active tenant and (in bearer mode) the
  tokens to localStorage, so sessions survive reloads and new tabs — what ERP users expect when
  they open records in several tabs. Injected scripts can read localStorage, so production
  apps should prefer `NEXT_PUBLIC_AUTH_MODE=cookie` with httpOnly cookies when the backend
  supports it; in cookie mode no token is stored client-side.
- **Hydration.** Everything session-dependent waits for `useAuthHydrated()` (false during
  prerender and the first hydration pass), so server HTML and the first client render match.
  Guards show skeletons meanwhile.
- **Guards are layered.** `AuthGuard` (route group layout) requires a session; each page wraps
  itself in `PermissionGuard` with an `AccessDenied` fallback, because hiding a menu entry
  doesn't stop anyone from typing the URL. `GuestGuard` keeps signed-in users out of `/login`.
- **Redirects.** `?next=` only accepts same-origin paths (`getSafeRedirect`), so login can't be
  turned into an open redirect. A deliberate sign-out sets `signedOut`, so the guard sends the
  user to plain `/login` instead of remembering the current page for the next person.
- **Session expiry.** A 401 triggers one refresh attempt (deduplicated by the API client); if it
  fails, `onSessionExpired` clears the store and does a full navigation to `/login?next=…`,
  which also drops every cached query.
- **Permissions stay fresh.** `AuthGuard` re-reads `/users/me` (5-minute stale time, refetch on
  focus), so roles changed on the server apply without signing in again.

### 11. Navigation config is the single source

`src/config/navigation.ts` drives the sidebar, breadcrumbs, command palette and the post-login
destination (the first page the user may open). Adding a page usually means one entry there
plus the page's own `PermissionGuard`.

### 12. In-browser mock backend

`src/mocks/createMockFetch` replaces `fetch` inside the API client, so the real request
pipeline (headers, refresh, error normalization, schemas) runs against mock handlers. It works
in every build mode, including static export. Each feature keeps its handlers next to its code
(`features/<name>/mock-handlers.ts`) and registers them in `src/mocks/index.ts`. Set
`NEXT_PUBLIC_ENABLE_MOCK_API=false` to talk to the real backend.

### 13. Persisted UI state renders the default first

`usePersistedState` (sidebar open/closed) and the other browser-state hooks return their
default during prerender and hydration, then switch to the stored value. A user who collapsed
the sidebar briefly sees it expanded on a full page load. Reading the cookie on the server
would avoid that, but only in `server` mode, so the template accepts the flash.

### 14. List state lives in the URL

`useDataTableState` keeps page, page size, sort, search and filters in query params through
`nuqs`, so a filtered view can be bookmarked, shared and restored with the back button. URL
updates are shallow (`history: "replace"` by default), so they work in every build mode.
Defaults are left out of the URL. Pages that read search params must render the table inside
`<Suspense>`, or the static prerender fails.

The wire format for list endpoints is defined once in `src/lib/list-query.ts`
(`?page=1&pageSize=10&search=…&sort=-updatedAt,name&status=active,draft`), and the mock
backend parses requests with the same file. To match another backend (JSON:API
`filter[status]`, `sort_by`/`order`, 0-based pages…), change `toListQuery` there.

### 15. The table is server-side; selection is per view

`useDataTable` sets `manualPagination`, `manualSorting` and `manualFiltering`: the backend
does the work and returns one page plus `meta.totalRecords`. Row selection is cleared whenever page,
sort, search or filters change, so bulk actions only touch rows the user can see. To export
"everything that matches", fetch with the current params and a large page size (the items
module does this, capped by `ITEM_EXPORT_LIMIT`) or add a backend export endpoint.

The search box debounces the URL write (`useDebouncedCallback`) rather than the value, so the
request key and the URL change together and a reset cancels any pending write.

### 16. One form pattern

- One Zod schema types the form values and the request payload.
- Field wrappers (`src/components/form/`) handle the label, `aria-invalid`, `aria-describedby`, the description and the error message.
- `disabled` goes on the control, not on the `Controller`: React Hook Form drops disabled fields from submitted values.
- `applyServerErrors` maps `ApiError.fieldErrors` onto fields (focusing the first one). Everything else goes to `errors.root.server`, rendered by `FormRootError`; RHF clears root errors on the next `handleSubmit`.
- `SubmitButton` is disabled while the mutation is pending, so a double click can't submit twice.

### 17. Exports run in the browser

`src/lib/export.ts` exports rows as CSV, Excel or PDF from one column description
(`ExportColumn`: header, raw value, optional `type` and `width`). Everything runs on the
client, so it works with a static export and needs no backend endpoint.

- **CSV**: RFC 4180 (CRLF, quoting), UTF-8 BOM so Excel reads non-ASCII text, and a `'` prefix on cells starting with `= + - @` to stop formula injection.
- **Excel** (`export-xlsx.ts`, `write-excel-file`): numbers stay numbers with display formats (`"Rp" #,##0`), dates are Excel dates, the header row is bold and frozen. Text cells are typed as strings, so formula-like text is never run. Excel dates have no time zone, so values are converted to the site's wall-clock time (`toWallClockDate`) first.
- **PDF** (`export-pdf.ts`, `jspdf` + `jspdf-autotable`): A4, landscape above five columns, a heading and a subtitle (the applied filters), the header repeated on every page, "Page 1 of 3" footers. Values are formatted with the site locale.
- **Reports** (`exportReport`, `reportSection`): several tables in one file, one Excel sheet or one PDF section each. Sections resolve their cells up front, so tables with different row types can share a report.
- The Excel and PDF modules are loaded with `import()` only when the user exports, so they don't weigh on page loads.
- `write-excel-file` was chosen over `exceljs`: it is a fraction of the size and actively maintained, and the template needs one styled sheet, not workbook editing.

### 18. Detail and form state in the URL

The item sheet opens from `?item=new` or `?item=<id>` (`useItemSheet`), not from a nested
route, so it works in a static export, survives a reload, can be linked to, and closes
with the back button (`history: "push"`). The table stays mounted underneath.

### 19. Form input and output types

When a form field holds a different type than the API needs (an empty number input is
`null`), the schema accepts the input shape and outputs the API shape
(`z.union([z.number(), z.null()]).pipe(z.number(...))`). The form is typed
`useForm<z.input<…>, unknown, z.output<…>>`, so `handleSubmit` receives values ready to send.

### 20. Optimistic updates where waiting hurts

Checkout clears the cart and lowers the tiles' stock before the server answers, so the
cashier can serve the next customer at once (`useCheckout`). `onMutate` snapshots the
cart and the products cache, `onError` restores both (merging any lines added meanwhile),
and `onSettled` refetches. Ordinary CRUD is not optimistic: it waits for the server and
then invalidates, which is simpler and always correct.

### 21. One pricing function

`computeTotals` in `src/features/kiosk/pricing.ts` is used by the cart and by the mock
server, so the amount shown is the amount charged. A real backend prices the order itself
(the client sends item ids and quantities, never prices); keep the client copy in step.

### 22. The mock database lives in memory

Mock data (`mockItems`, the seeded order history) is module state in the browser tab.
Client-side navigation keeps it, so a kiosk sale or a new item shows up on other pages; a
full reload restores the seed. Seeds use `createRandom` with a fixed seed, and the order
history is generated relative to today, so the dashboard always has recent data.

### 23. Tests: units in Node, flows against real builds

Unit tests cover framework-free code only (no DOM, no React), so they stay fast and run in
`npm run check`. Components are tested through the end-to-end suite instead, which drives
production builds in a real browser, once per build mode (`server` and `export`), because
"core features run in every build mode" is a rule worth enforcing automatically. Both builds
must exist before `npm run test:e2e`; build the export first, since `next build` reuses `.next/`.

The mock data lives in page memory, so each test starts from the seed. A test that needs
changed data on another page navigates with in-app links rather than `page.goto`.

### 24. Container images per build mode

The Node.js image runs the `standalone` output (about 26 MB of app files on
`node:24-alpine`); the static image serves `out/` with nginx and has no Node.js at all.
Since `NEXT_PUBLIC_*` values are inlined at build time, they are Docker build arguments
and images are built per environment; promoting one image across environments would need
runtime configuration (for example a `/config.json` fetched at startup), which the template
leaves out to keep static exports simple.

### 25. Offline sales: queue, idempotency, explicit network mode

A kiosk must keep selling when the connection drops, so checkout decides itself what
"offline" means instead of letting React Query pause the mutation (`networkMode: "always"`):
no connection or a retryable failure (status 0, 408, 429, 5xx) queues the sale; any other
error is a refusal and rolls back. Queued sales persist in IndexedDB (localStorage is
synchronous, small and easier to lose) and are replayed in order with their original
`Idempotency-Key`, which is what makes "send again until it works" safe. The backend has to
honour that key; without it, a timeout that actually succeeded would create a duplicate
order on replay.

Stock shown on the tiles stays optimistically reduced for queued sales until they are sent.
The client can't know whether a queued sale will be accepted, so the server's answer on sync
(sent, or refused with a reason) is the source of truth.

### 26. Client-side i18n without locale routes

Locale-prefixed routes (`/id/items`) need a server or middleware to pick the language, which
a static export doesn't have. The language is therefore chosen on the client (browser
language, then the user's stored choice) and applied by `I18nProvider`, which re-renders the
app once when it changes, so formatted numbers and dates update too. Prerendered HTML and the
first client render use `siteConfig.defaultLocale`; guards show skeletons until the session
loads, so users rarely see the switch. Projects that need SEO-friendly translated URLs can
move to `next-intl` with routing in `server` mode; the dictionaries carry over.

Dictionaries are plain typed objects. English is the reference: `Messages` is derived from it
and every other language is typed against it, so missing keys are compile errors and a unit
test checks that placeholders match. Messages that depend on a count use `{ one, other }`
and `Intl.PluralRules`; Indonesian needs only `other`.

Strings that are not UI (permission names, role names, data from the backend, mock server
messages) are not translated.

### 27. Production defaults

- **Mock code is compiled out** when `NEXT_PUBLIC_ENABLE_MOCK_API` is "false" or "0" (see the pitfall below on how).
- **Security headers** are sent by Next.js in the server modes and by the host for static exports (`deploy/docker/nginx.conf`). A Content-Security-Policy depends on the project's API and asset domains, so the template doesn't guess one.
- **Not indexed**: admin, ERP and kiosk apps sit behind a sign-in, so `noindex` metadata and a disallow-all `robots.txt` are the default.
- **Errors are reported in one place** (`reportError`). Only what points at a bug or an outage is reported: render errors, 5xx, responses that broke their schema, non-API exceptions in queries and mutations, storage failures. Validation errors, 401/403/404 and offline are expected and stay out of the tracker.

### 28. One API contract, the reference backend's

The frontend follows one written contract, [API-CONTRACT.md](API-CONTRACT.md), taken from
the ayaka backend rather than invented for the template: an envelope
`{ status, message, data, meta, errorField, requestId }` on every response, ayaka's
pagination `meta`, and its auth endpoints. Other backends (Columbina) are aligned to the
same document, so one frontend fits all of them and the mock API is a faithful stand-in.

- **Login returns tokens only**; the user comes from `GET /users/me`. `useLogin` stores the
  tokens first so the API client sends them on that call, and clears them if it fails.
- **Refresh tokens rotate**: the store keeps the pair from each refresh. Logout sends the
  refresh token so the server revokes it.
- **One role, mapped to permissions** in `src/config/roles.ts` by `toAuthUser`. The guards
  still check permissions, not roles, so a backend that later sends `permissions` on the user
  needs no UI change.
- **Error code** is the envelope's `status` (`UNPROCESSABLE_ENTITY`…) unless the body adds a
  finer `code`; field errors come from `errorField`. A form whose field names differ from the
  request's maps them with `applyServerErrors(…, { rename })`.
- Everything contract-specific sits at the edges (`features/*/api.ts`, `schemas.ts`,
  `lib/schemas.ts`, `normalizeErrorBody`), so another contract is still a contained change.

## Known pitfalls

- **lucide-react v1 renamed some icons**: `TriangleAlert` → `TriangleExclamationPoint`,
  `CircleAlert` → `CircleExclamationPoint`, `FileQuestion` → `FileQuestionMark`, `Home` → `House`;
  `Building2` and `Loader2` are gone (use `Building`, `LoaderCircle`). The `…Icon` aliases
  (`MoonIcon`) still exist. Check `node_modules/lucide-react/dist/lucide-react.d.ts` when unsure.
- **`CommandDialog` (radix-nova) is only the dialog frame.** Wrap its content in `<Command>`,
  or cmdk crashes with "Cannot read properties of undefined (reading 'subscribe')".
- **`SidebarProvider` doesn't include a `TooltipProvider`**; `AppProviders` supplies one.
- **Next.js 16.3+ error boundaries** receive `error: unknown` and `retry()` (not `reset()`, which still
  exists but doesn't re-fetch). Narrow `error` before reading `message` or `digest`.
- **Static export on Windows nests segment prefetch files.** Next.js 16.4 names them by replacing
  `/` with `.` in the segment path, but on Windows that path uses `\`, so it writes folders
  (`__next.!KGF1dGgp/login/__PAGE__.txt`) instead of flat files (`__next.!KGF1dGgp.login.__PAGE__.txt`)
  and every route prefetch 404s. `npm run build:export` flattens them after the build; a plain
  `next build` with `BUILD_OUTPUT=export` does not. Builds on Linux/macOS are unaffected.
- **Node.js 26 has an experimental global `localStorage`.** Code that may run during prerender must
  use `window.localStorage` (which throws on the server) rather than the bare global.
- **shadcn CLI**
  - It stops at an overwrite prompt when run non-interactively. Use `--overwrite` only for files that may be replaced.
  - Don't overwrite `src/components/ui/sonner.tsx`; the generated version uses old icon names.
  - It has downgraded `recharts` in `package.json` before. Review the `package.json` diff after every `shadcn add`.
- **`src/components/ui/checkbox.tsx` was edited** to show a minus icon when indeterminate (select-all with some rows selected). Re-apply after a `shadcn add checkbox --overwrite`.
- **`crypto.randomUUID()` only exists in secure contexts** (HTTPS and `localhost`). A static export opened over plain HTTP on a LAN address would crash on it; the mocks build ids from `Date.now()` instead.
- **Recharts inside a card**: give `ChartContainer` an explicit height class (`aspect-auto h-72`) that includes the axis labels, or the card grows a nested scrollbar. Set `isAnimationActive={false}` for data that refetches often.
- **PDF fonts**: jsPDF's built-in Helvetica covers Latin scripts (Indonesian included) but not Arabic, CJK and others; embed a TTF with `doc.addFileToVFS` / `doc.addFont` for those. Intl output contains non-breaking and narrow spaces, which `formatExportValue` turns into plain spaces for the same reason.
- **End-to-end tests on a laptop**: too many parallel browsers starve the CPU and tests time out at random. Local runs use 25% of the cores; CI uses 2 workers and 2 retries.
- **Standalone servers listen on `localhost` by default.** In a container set `HOSTNAME=0.0.0.0` (the Dockerfile does), or the port is unreachable from outside.
- **nginx and trailing slashes**: keep `absolute_redirect off`, or the `/items` → `/items/` redirect points at the container's internal port.
- **Stop `npm run dev` before installing or updating packages.** A dev server that runs (or caches) while `node_modules` changes can keep a stale "can't resolve" result, e.g. `Can't resolve 'shadcn/tailwind.css'`. Stop it, delete `.next/`, start it again, then hard-refresh the browser tab: errors printed as `[browser]` right after a restart are the old tab replaying what it showed before.
- **React Query pauses work while offline** (`networkMode: "online"`, the default): queries and mutations wait instead of failing. That is right for reads; for an action that must complete offline, set `networkMode: "always"` and handle the offline case, as `useCheckout` does.
- **The mock API can't tell it's offline by itself**: it runs in the page, so `createMockFetch` checks `navigator.onLine` to fail like a real request would.
- **Nothing imported by a Server Component may import React hooks.** `src/lib/utils.ts` (used by Server Components) reads the language, so the language store uses `zustand/vanilla`; the hooks live in `src/lib/i18n/react.tsx`. Importing `zustand`'s `create` there breaks the build with "useSyncExternalStore ... Client Components".
- **shadcn primitives were edited for i18n**: `dialog.tsx`, `sheet.tsx` ("Close") and `sidebar.tsx` (toggle and mobile sheet labels) call `useTranslations`. Re-apply after `shadcn add ... --overwrite`.
- **Page metadata titles stay in the default language** in the prerendered HTML; `I18nProvider` sets `document.title` in the active language after load, and keeps it there with a `MutationObserver`, because Next.js rewrites the title from metadata on client navigations, sometimes after React effects have run.
- **Dropping code with an env flag needs the literal.** `if (process.env.NEXT_PUBLIC_X !== "false") { await import(...) }` is removed from the bundle when X is "false", because Next.js inlines the value and the minifier folds the comparison. The same test through an imported constant (`if (FLAG)`) is not folded across modules, so the code ships anyway. Check by building with the flag off and searching `out/_next` for a string from the code that should be gone.
- **Accessible names must contain the visible text** (axe `label-content-name-mismatch`, WCAG 2.5.3). Don't put an `aria-label` on a control that shows text; add `sr-only` text next to it instead, so speech users can say what they see.
- **Status colors are tuned for text contrast.** `--success` and `--destructive` (light) are dark enough for small text on white and on their own 10% tint. Re-run `e2e/a11y.spec.ts` after changing any color token.
- **Next.js renders a route announcer with `role="alert"`.** In tests, find form errors by their text, not with `getByRole("alert")`, which matches both.
- **Playwright fixtures and `react-hooks/rules-of-hooks`**: the fixture callback named `use` looks like React's `use` hook to ESLint, so the rule is off for `e2e/**`.
- **Real timers in Vitest**: a test that waited for `AbortSignal.timeout()` to fire passed alone but hung when other tests ran first in the same worker. The timeout test makes the transport throw a `TimeoutError` instead; the client's handling is what is under test, not the runtime's timers.
- **cmdk owns `aria-selected`** on `CommandItem` (it marks the highlighted item). Multi-select lists such as the faceted filter show their checked state with an icon and screen-reader text instead.
- **React Compiler lint rules** (`eslint-plugin-react-hooks` 7): `useReactTable` triggers `react-hooks/incompatible-library` (disabled on that line in `use-data-table.ts`), and returning a function with properties attached by `Object.assign` trips `react-hooks/refs`. Return a plain object instead, as `useDebouncedCallback` does.
- **`src/hooks/use-mobile.ts` was rewritten** on `useSyncExternalStore` (via `useMediaQuery`). If the
  shadcn CLI overwrites it, restore this version: the generated one calls `setState` inside an effect.
- **Next.js 16 changes**: `middleware` is now `proxy`; `next lint` is gone (use `eslint`);
  `next typegen` generates global types such as `LayoutProps<"/">`. Version-matched docs ship
  in `node_modules/next/dist/docs/`.
- **`next build` empties `.next/`**, so run `npm run start:standalone` right after `npm run build:standalone`.
- **npm blocks the `unrs-resolver` postinstall script.** Harmless: ESLint works without it.
- **Windows**: after installing Node.js, quit VS Code completely (File → Exit) so terminals pick up the new `PATH`.
