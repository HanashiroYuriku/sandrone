import { expect, test } from "./fixtures";

test("command palette opens with Ctrl+K, lists allowed pages and navigates", async ({
  app,
  page,
}) => {
  await app.signIn("cashier");
  await page.keyboard.press("Control+k");
  const palette = page.getByRole("dialog");
  await expect(palette).toContainText("Items");
  await expect(palette).not.toContainText("Dashboard");
  await page.keyboard.type("kiosk");
  await page.keyboard.press("Enter");
  await app.expectPath("/kiosk");
});

test("breadcrumbs show the menu group", async ({ app, page }) => {
  await app.signIn("manager");
  await app.goto("/items");
  await expect(page.locator('[data-slot="breadcrumb"]')).toContainText("Operations");
});

test("the collapsed sidebar stays collapsed after a reload", async ({ app, page }) => {
  await app.signIn("manager");
  const sidebar = page.locator('[data-slot="sidebar"][data-state]').first();
  await expect(sidebar).toHaveAttribute("data-state", "expanded");
  await page.getByRole("button", { name: "Toggle Sidebar" }).first().click();
  await expect(sidebar).toHaveAttribute("data-state", "collapsed");
  await page.reload();
  await expect(sidebar).toHaveAttribute("data-state", "collapsed");
});

test("the theme toggle switches between light and dark", async ({ app, page }) => {
  await app.signIn("manager");
  const html = page.locator("html");
  const before = (await html.getAttribute("class"))?.includes("dark") ?? false;
  await page.getByRole("button", { name: "Toggle color theme" }).click();
  await expect(html).toHaveClass(before ? /\blight\b/ : /\bdark\b/);
});

test.describe("404", () => {
  // The browser logs the 404 response of the page itself.
  test.use({ expectedConsoleErrors: [/status of 404/] });

  test("unknown URLs show the 404 page", async ({ app, page }) => {
    const response = await app.goto("/does-not-exist");
    expect(response?.status()).toBe(404);
    await expect(page.getByText("Page not found").first()).toBeVisible();
  });
});

test.describe("mobile", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("the sidebar is a drawer that closes after navigating", async ({ app, page }) => {
    await app.signIn("manager");
    await app.goto("/items");
    await page.getByRole("button", { name: "Toggle Sidebar" }).first().click();
    const drawer = page.locator('[data-mobile="true"]');
    await expect(drawer).toBeVisible();
    await drawer.getByRole("link", { name: "Kiosk" }).click();
    await app.expectPath("/kiosk");
    await expect(drawer).toHaveCount(0);
  });
});

test.describe("kiosk shell", () => {
  test("is touch-sized, shows connection state and offers a way back", async ({ app, page }) => {
    await app.signIn("cashier");
    await app.goto("/kiosk");
    await expect(page.getByRole("complementary", { name: "Current order" })).toBeVisible();
    await expect(page.locator("[data-touch]")).toHaveCount(1);
    await expect(page.getByRole("status").filter({ hasText: "Online" })).toBeVisible();
    // The cashier can also open /items, so the kiosk offers "Exit kiosk" instead of sign out.
    await page.getByRole("link", { name: "Exit kiosk" }).click();
    await app.expectPath("/items");
  });
});
