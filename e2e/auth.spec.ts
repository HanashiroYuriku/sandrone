import { ACCOUNTS, expect, test } from "./fixtures";

test.describe("sign in", () => {
  test("/ and protected pages send guests to login, remembering the page", async ({ app }) => {
    await app.goto("/");
    await app.expectPath("/login");

    await app.goto("/items");
    await app.expectPath("/login");
    expect(app.searchParams().get("next")).toBe(app.path("/items"));
  });

  test("validates on the client, then shows the server's error", async ({ app, page }) => {
    await app.goto("/login");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page.getByText("Enter a valid email address.")).toBeVisible();
    await expect(page.getByLabel("Email")).toHaveAttribute("aria-invalid", "true");

    await page.getByLabel("Email").fill(ACCOUNTS.cashier.email);
    await page.getByLabel("Password", { exact: true }).fill("wrong");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    // Not getByRole("alert"): the Next.js route announcer is an alert region too.
    await expect(page.getByText("Incorrect email or password.")).toBeVisible();
  });

  test("honours ?next= after signing in", async ({ app, page }) => {
    await app.goto("/items");
    await app.expectPath("/login");
    await page.getByLabel("Email").fill(ACCOUNTS.cashier.email);
    await page.getByLabel("Password", { exact: true }).fill("password");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await app.expectPath("/items");
  });

  test("ignores a ?next= that points to another site", async ({ app, page }) => {
    await app.goto("/login?next=//evil.example/x");
    await page.getByRole("button", { name: new RegExp(ACCOUNTS.admin.email) }).click();
    await app.expectPath("/dashboard");
  });

  test("keeps signed-in users away from /login", async ({ app }) => {
    await app.signIn("manager");
    await app.goto("/login");
    await app.expectPath("/dashboard");
  });

  test("forgot password confirms without revealing accounts", async ({ app, page }) => {
    await app.goto("/forgot-password");
    await page.getByLabel("Email").fill("someone@seleniasync.com");
    await page.getByRole("button", { name: "Send reset link" }).click();
    await expect(page.getByText("Check your inbox")).toBeVisible();
  });
});

test.describe("permissions", () => {
  test("each role sees only its pages in the menu", async ({ app, page }) => {
    const nav = page.locator('[data-sidebar="content"]');

    await app.signIn("cashier");
    await expect(nav).toContainText("Items");
    await expect(nav).toContainText("Kiosk");
    await expect(nav).not.toContainText("Dashboard");
    await app.signOut("cashier");

    await app.signIn("admin");
    for (const label of ["Dashboard", "Items", "Kiosk"]) await expect(nav).toContainText(label);
  });

  test("a page without permission shows Access denied", async ({ app, page }) => {
    await app.signIn("cashier");
    await app.goto("/dashboard");
    await expect(page.getByText("You don't have access to this page")).toBeVisible();
  });
});

test.describe("sign out", () => {
  test("ends the session and does not remember the page", async ({ app }) => {
    await app.signIn("cashier");
    await app.goto("/items");
    await app.signOut("cashier");
    expect(app.searchParams().has("next")).toBe(false);

    await app.goto("/items");
    await app.expectPath("/login");
  });
});
