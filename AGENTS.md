# AGENTS.md

Sandrone is a frontend template built on Next.js 16 (App Router), React 19 and TypeScript, for SaaS, ERP, kiosk and dashboard apps. See [README.md](README.md) for the full description and [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the decisions and known pitfalls.

## Starting a New Project

1. Change the identity: `package.json`, `src/config/site.ts`, `src/components/layout/brand.tsx` and `LICENSE`.
2. Copy `.env.example` to `.env.local`. For a real backend, set `NEXT_PUBLIC_API_BASE_URL` and `NEXT_PUBLIC_ENABLE_MOCK_API=false`.
3. Match `src/features/auth/api.ts` and `schemas.ts` to the login endpoints of the backend. [docs/API-CONTRACT.md](docs/API-CONTRACT.md) describes what the template expects.
4. Remove the example modules you do not need, in the order `dashboard`, `kiosk`, `items`. The table under "Starting a New Project" in the README lists what to edit for each.
5. Keep `src/features/items/` until your first own module works. It is the pattern to copy.

## Commands

| Command                                      | Purpose                                            |
| -------------------------------------------- | -------------------------------------------------- |
| `npm install`                                | Install the packages                               |
| `npm run dev`                                | Start on `http://localhost:3000` with the mock API |
| `npm run check`                              | Typecheck, lint, format check and unit tests       |
| `npx vitest run src/lib/form.test.ts`        | Run one unit test file                             |
| `npm run format`                             | Format everything                                  |
| `npm run build:export`, then `npm run build` | Both builds that the end-to-end tests need         |
| `npm run test:e2e`                           | End-to-end tests against both builds               |

## Project Structure

- `src/app/`: routes, grouped as `(auth)`, `(dashboard)` and `(kiosk)`.
- `src/features/<name>/`: one business area: `schemas.ts`, `api.ts`, `hooks.ts`, `components/`, `mock-handlers.ts`.
- `src/components/`: shared UI. `ui/` holds the shadcn/ui primitives, which you may edit.
- `src/lib/`: API client, permissions, forms, export, translations. It never imports from `src/features/`.
- `src/config/`: environment, site, navigation and roles.
- `src/mocks/`: the mock backend that runs in the browser.
- `e2e/`: Playwright tests.

## Architecture

- Core features must work in all three build modes (`server`, `standalone`, `export`). Do not make them depend on Route Handlers, Server Actions, `proxy.ts` or dynamic route segments.
- Data goes: component → `hooks.ts` or `itemQueries` → `api.ts` → `src/lib/api-client.ts` → backend or mock. Components never call `fetch`.
- Lists keep page, sort, search and filters in the URL through `useDataTableState`.
- Guards only shape the UI. The backend must check every permission itself.

## Conventions

- Server Components by default; put `"use client"` on the smallest component that needs it.
- No `any`. Types of requests and responses are inferred from the Zod schemas.
- Every visible text comes from `src/lib/i18n/messages/en.ts` and `id.ts` through `useTranslations`. A key missing in one language fails the typecheck.
- Success and error toasts go in the `meta` of a query or mutation, not in try/catch.
- Forms use one Zod schema for the form and the request, and `applyServerErrors` for errors from the server. Copy from `src/features/items/components/`.
- Use the color tokens from `src/app/globals.css`, not fixed colors, so dark mode and contrast keep working.
- Import `cn` from `@/lib/utils`.
- Commits: small, English, Conventional Commits (`feat:`, `fix:`, `docs:`). No `Co-Authored-By` line and no AI attribution.

## Common Tasks

### Add a feature module

1. Copy the layout of `src/features/items/` to `src/features/<name>/`.
2. Register its mock handlers in `src/mocks/index.ts`.
3. Add the page in the right route group, wrapped in `PermissionGuard`. Wrap parts that read the URL in `<Suspense>`.
4. Add the menu entry with its access rule to `src/config/navigation.ts`, and the permissions to `src/config/roles.ts`.
5. Add the texts to `en.ts` and `id.ts`.
6. Add unit tests next to the code and one end-to-end spec in `e2e/`.

### Add an environment variable

1. Add it to `.env.example`, and to `schema` and `runtimeEnv` in `src/config/env.ts`.
2. Write it out in full (`process.env.NEXT_PUBLIC_NAME`), or Next.js cannot inline it.

## Boundaries

- Read "Known pitfalls" in `docs/ARCHITECTURE.md` before you update a dependency or run `npx shadcn@latest add`. Do not overwrite `src/components/ui/sonner.tsx`.
- Several packages are held below their latest major version on purpose. Ask before raising one or adding a new one.
- `next dev` writes the marked Next.js blocks in this file. Leave them in place; they come back when you remove them.
- Never put a secret in a `NEXT_PUBLIC_` variable, and never commit `.env.local`.

## Before You Finish

```bash
npm run check
npm run build:export
npm run build
npm run test:e2e
```

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
