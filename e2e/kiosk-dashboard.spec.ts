import type { Page } from "@playwright/test";

import { expect, rupiah, test } from "./fixtures";

const products = (page: Page) => page.getByRole("list", { name: "Products" }).getByRole("button");
const cart = (page: Page) => page.getByRole("complementary", { name: "Current order" });
const productName = async (tile: ReturnType<typeof products>) =>
  ((await tile.getAttribute("aria-label")) ?? "").replace(/^Add /, "").split(",")[0] ?? "";

test.describe("kiosk", () => {
  test.beforeEach(async ({ app, page }) => {
    await app.signIn("manager");
    await app.goto("/kiosk");
    await expect(products(page).first()).toBeVisible();
  });

  test("category tabs filter the products and go to the URL", async ({ app, page }) => {
    await page.getByRole("radio", { name: "Beverage" }).click();
    await app.expectParam("category", "beverage");
    const categories = await page
      .getByRole("list", { name: "Products" })
      .locator("li button > div:first-child > p:first-child")
      .allInnerTexts();
    expect(categories.length).toBeGreaterThan(0);
    expect(categories.every((category) => category === "Beverage")).toBe(true);
  });

  test("cart quantities and totals with tax", async ({ page }) => {
    const tile = products(page).first();
    const name = await productName(tile);
    await tile.click();
    await tile.click();
    const lines = cart(page).getByRole("list", { name: "Order lines" });
    await expect(lines).toContainText(name);
    await expect(lines).toContainText("× 2");

    await cart(page)
      .getByRole("button", { name: `One less ${name}` })
      .click();
    await expect(lines).toContainText("× 1");

    const subtotal = rupiah(await cart(page).locator("dt:text-is('Subtotal') + dd").innerText());
    const total = rupiah(await cart(page).locator("dt:text-is('Total') + dd").innerText());
    expect(total).toBe(subtotal + Math.round(subtotal * 0.11));
  });

  test("checkout clears the cart at once, then shows the receipt", async ({ page }) => {
    await products(page).first().click();
    const total = rupiah(await cart(page).locator("dt:text-is('Total') + dd").innerText());
    await cart(page).getByRole("radio", { name: "QRIS" }).click();
    await cart(page)
      .getByRole("button", { name: /^Charge/ })
      .click();

    await expect(cart(page).getByRole("list", { name: "Order lines" })).toHaveCount(0);
    const receipt = page.getByRole("dialog");
    await expect(receipt.getByText(/^Paid Rp/)).toBeVisible();
    expect(rupiah(await receipt.getByText(/^Paid Rp/).innerText())).toBe(total);
    await expect(receipt).toContainText("QRIS");
    await receipt.getByRole("button", { name: "Done" }).click();
    await expect(receipt).toHaveCount(0);
  });

  test("a refused checkout restores the cart", async ({ app, page }) => {
    const tile = products(page).first();
    const name = await productName(tile);
    await tile.click();

    // Delete the product from the catalog, navigating in-app so the mock data persists.
    await page.getByRole("link", { name: /Exit kiosk/ }).click();
    await app.expectPath("/dashboard");
    await app.navLink("Items").click();
    await app.expectPath("/items");
    await page.getByRole("searchbox", { name: "Search name or SKU" }).fill(name);
    await app.expectParam("q", name);
    await expect(page.locator("tbody tr").first()).toContainText(name);
    // Several items can share a name prefix: delete every match.
    await page.getByRole("checkbox", { name: "Select all rows on this page" }).click();
    await page
      .getByRole("toolbar", { name: "Bulk actions" })
      .getByRole("button", { name: "Delete" })
      .click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
    await expect(app.toast("Items deleted")).toBeVisible();

    await app.navLink("Kiosk").click();
    await app.expectPath("/kiosk");
    await expect(cart(page)).toContainText(name);
    await cart(page)
      .getByRole("button", { name: /^Charge/ })
      .click();
    await expect(app.toast("Checkout failed")).toBeVisible();
    await expect(cart(page).getByRole("list", { name: "Order lines" })).toContainText(name);
  });
});

test.describe("dashboard", () => {
  test("KPIs, charts, periods and table views", async ({ app, page }) => {
    await app.signIn("manager");
    const kpis = page.getByRole("region", { name: /Key figures/ }).locator("[data-slot=card]");
    await expect(kpis).toHaveCount(4);
    await expect(kpis.first()).toContainText("vs previous 30 days");
    await expect(page.locator(".recharts-area-curve")).toHaveCount(1);
    await expect(page.locator(".recharts-bar-rectangle").first()).toBeVisible();

    await page.getByRole("radio", { name: "7 days" }).click();
    await app.expectParam("range", "7d");
    await page.getByRole("radio", { name: "Table" }).first().click();
    await expect(page.locator("table[aria-label='Daily revenue'] tbody tr")).toHaveCount(7);

    await page.getByRole("radio", { name: "90 days" }).click();
    await app.expectParam("range", "90d");
    await expect(page.locator("table[aria-label='Daily revenue'] tbody tr")).toHaveCount(90);
  });

  test("a kiosk sale shows up in today's orders", async ({ app, page }) => {
    await app.signIn("manager");
    await app.goto("/dashboard?range=7d");
    await page.getByRole("radio", { name: "Table" }).first().click();
    const today = page
      .locator("table[aria-label='Daily revenue'] tbody tr")
      .first()
      .locator("td")
      .nth(1);
    await expect(today).toHaveText(/\d/);
    const before = rupiah(await today.innerText());

    await app.navLink("Kiosk").click();
    await app.expectPath("/kiosk");
    await products(page).first().click();
    await cart(page)
      .getByRole("button", { name: /^Charge/ })
      .click();
    await page.getByRole("dialog").getByRole("button", { name: "Done" }).click();

    await page.getByRole("link", { name: /Exit kiosk/ }).click();
    await app.expectPath("/dashboard");
    await page.getByRole("radio", { name: "7 days" }).click();
    await page.getByRole("radio", { name: "Table" }).first().click();
    await expect.poll(async () => rupiah(await today.innerText())).toBe(before + 1);
  });
});
