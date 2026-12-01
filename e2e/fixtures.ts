import { test as base, expect, type Page } from "@playwright/test";

/** Demo accounts from the mock API (src/features/auth/mock-handlers.ts). */
export const ACCOUNTS = {
  admin: { email: "admin@seleniasync.com", name: "Hanashiro Yuriku" },
  manager: { email: "manager@seleniasync.com", name: "Yuriku" },
  cashier: { email: "cashier@seleniasync.com", name: "Riku" },
} as const;

export type Account = keyof typeof ACCOUNTS;

/** Helpers that hide the differences between build modes (trailing slashes). */
export class App {
  constructor(
    readonly page: Page,
    /** Static exports use `trailingSlash: true`. */
    private readonly trailingSlash: boolean,
  ) {}

  /** `/items?x=1` → `/items/?x=1` in export mode. */
  path(path: string): string {
    if (!this.trailingSlash) return path;
    const [pathname = "/", search] = path.split("?");
    const withSlash = pathname.endsWith("/") ? pathname : `${pathname}/`;
    return search === undefined ? withSlash : `${withSlash}?${search}`;
  }

  async goto(path: string) {
    return this.page.goto(this.path(path));
  }

  /** Waits until the URL path is `pathname` (either slash style). */
  async expectPath(pathname: string | RegExp) {
    const pattern =
      typeof pathname === "string"
        ? new RegExp(`^${pathname.replace(/\/$/, "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}/?$`)
        : pathname;
    await expect.poll(() => new URL(this.page.url()).pathname).toMatch(pattern);
  }

  searchParams(): URLSearchParams {
    return new URL(this.page.url()).searchParams;
  }

  /** Waits for a query param to equal `value` (`null`: absent). */
  async expectParam(key: string, value: string | null) {
    await expect.poll(() => this.searchParams().get(key)).toBe(value);
  }

  /** Signs in with a demo account button on the login page. */
  async signIn(account: Account, from = "/login") {
    await this.goto(from);
    await this.page
      .getByRole("button", { name: new RegExp(ACCOUNTS[account].email.replace(/\./g, "\\.")) })
      .click();
    await expect.poll(() => new URL(this.page.url()).pathname).not.toMatch(/^\/login/);
  }

  /** Signs out through the sidebar user menu. */
  async signOut(account: Account) {
    await this.page.getByRole("button", { name: new RegExp(ACCOUNTS[account].email) }).click();
    await this.page.getByRole("menuitem", { name: "Sign out" }).click();
    await this.expectPath("/login");
  }

  /** A sidebar link; clicking it navigates client-side (the mock data survives). */
  navLink(name: string) {
    return this.page.locator('[data-sidebar="menu-button"]').filter({ hasText: name });
  }

  toast(text: string | RegExp) {
    return this.page.locator("[data-sonner-toast]").filter({ hasText: text }).first();
  }
}

interface Fixtures {
  app: App;
  /** Console errors a test expects (e.g. a 404 page logs its own 404). */
  expectedConsoleErrors: RegExp[];
  failOnConsoleErrors: void;
}

export const test = base.extend<Fixtures>({
  expectedConsoleErrors: [[], { option: true }],
  app: async ({ page }, use, testInfo) => {
    await use(new App(page, testInfo.project.name === "export"));
  },
  // Every test fails on an uncaught exception or a console error, without asking for it.
  failOnConsoleErrors: [
    async ({ page, expectedConsoleErrors }, use) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
      page.on("console", (message) => {
        if (message.type() === "error") errors.push(message.text());
      });
      await use();
      const unexpected = errors.filter(
        (error) => !expectedConsoleErrors.some((pattern) => pattern.test(error)),
      );
      expect(unexpected, "console errors").toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

/** Parses "Rp 12.500" (any spacing) into 12500. */
export function rupiah(text: string): number {
  return Number(text.replace(/[^\d]/g, ""));
}
