import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";

import { expect, test, type App } from "./fixtures";

/**
 * Automated accessibility checks (axe-core, WCAG 2.1 A and AA) on the main screens, in
 * light and dark mode. Automated checks catch a part of the problems (contrast, names,
 * roles, ARIA misuse); keyboard and screen reader passes are still worth doing by hand.
 *
 * Markup is the same in both build modes, so these run once (in the `export` project).
 */

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

async function expectNoViolations(page: Page, label: string) {
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  const summary = violations.map(
    (violation) =>
      `${violation.id} (${violation.impact}): ${violation.help}\n` +
      violation.nodes
        .slice(0, 5)
        .map((node) => `    ${node.target.join(" ")}`)
        .join("\n"),
  );
  expect(summary, `axe violations on ${label}`).toEqual([]);
}

interface Screen {
  name: string;
  signedIn: boolean;
  open: (app: App, page: Page) => Promise<void>;
}

const screens: Screen[] = [
  {
    name: "sign in",
    signedIn: false,
    open: async (app, page) => {
      await app.goto("/login");
      await expect(page.getByRole("button", { name: "Sign in", exact: true })).toBeVisible();
    },
  },
  {
    name: "sign in with errors",
    signedIn: false,
    open: async (app, page) => {
      await app.goto("/login");
      await page.getByRole("button", { name: "Sign in", exact: true }).click();
      await expect(page.getByText("Enter a valid email address.")).toBeVisible();
    },
  },
  {
    name: "reset password with errors",
    signedIn: false,
    open: async (app, page) => {
      await app.goto("/reset-password?token=mock-reset-unknown");
      await page.getByRole("button", { name: "Set new password" }).click();
      await expect(page.getByText("Use at least 8 characters.").first()).toBeVisible();
    },
  },
  {
    name: "email verified",
    signedIn: false,
    open: async (app, page) => {
      await app.goto(`/verify-email?token=mock-verify-a11y-${Date.now()}`);
      await expect(page.getByText("Email verified")).toBeVisible();
    },
  },
  {
    name: "dashboard",
    signedIn: true,
    open: async (app, page) => {
      await app.goto("/dashboard");
      await expect(page.locator(".recharts-area-curve")).toHaveCount(1);
    },
  },
  {
    name: "items table with a selection",
    signedIn: true,
    open: async (app, page) => {
      await app.goto("/items");
      await expect(page.getByText(/^1–10 of 128$/)).toBeVisible();
      await page.getByRole("checkbox", { name: "Select row" }).first().click();
    },
  },
  {
    name: "item form",
    signedIn: true,
    open: async (app, page) => {
      await app.goto("/items?item=new");
      const sheet = page.getByRole("dialog", { name: "New item" });
      await sheet.getByRole("button", { name: "Create item" }).click();
      await expect(sheet.getByText("Enter a price.")).toBeVisible();
    },
  },
  {
    name: "kiosk with a cart",
    signedIn: true,
    open: async (app, page) => {
      await app.goto("/kiosk");
      const products = page.getByRole("list", { name: "Products" }).getByRole("button");
      await products.first().click();
      await expect(page.getByRole("list", { name: "Order lines" })).toBeVisible();
    },
  },
];

for (const colorScheme of ["light", "dark"] as const) {
  test.describe(`accessibility, ${colorScheme} mode`, () => {
    test.use({ colorScheme });

    test.beforeEach(({}, testInfo) => {
      test.skip(testInfo.project.name !== "export", "Same markup in both build modes.");
    });

    for (const screen of screens) {
      test(screen.name, async ({ app, page }) => {
        if (screen.signedIn) await app.signIn("manager");
        await screen.open(app, page);
        await expectNoViolations(page, `${screen.name} (${colorScheme})`);
      });
    }
  });
}
