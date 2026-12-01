import { readFile } from "node:fs/promises";

import type { Page } from "@playwright/test";

import { expect, rupiah, test } from "./fixtures";

const products = (page: Page) => page.getByRole("list", { name: "Products" }).getByRole("button");
const cart = (page: Page) => page.getByRole("complementary", { name: "Current order" });
/** The product name: the second line of the tile (after the category). */
const productName = async (tile: ReturnType<typeof products>) =>
  (await tile.locator("p").nth(1).innerText()).trim();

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
      .locator("li button > div:first-child > p:first-of-type")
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

test.describe("kiosk offline", () => {
  // Leaving the network logs failed resource loads; the app itself must not error.
  test.use({ expectedConsoleErrors: [/ERR_INTERNET_DISCONNECTED/] });

  test.beforeEach(async ({ app, page }) => {
    await app.signIn("manager");
    await app.goto("/kiosk");
    await expect(products(page).first()).toBeVisible();
  });

  test("a sale without connection is saved and sent when the connection is back", async ({
    app,
    page,
    context,
  }) => {
    await context.setOffline(true);
    await products(page).first().click();
    const total = rupiah(await cart(page).locator("dt:text-is('Total') + dd").innerText());
    await cart(page)
      .getByRole("button", { name: /^Charge/ })
      .click();

    const receipt = page.getByRole("dialog");
    await expect(receipt.getByText(/^Saved offline/)).toBeVisible();
    expect(rupiah(await receipt.getByText(/^Saved offline/).innerText())).toBe(total);
    await receipt.getByRole("button", { name: "Done" }).click();
    await expect(cart(page).getByRole("list", { name: "Order lines" })).toHaveCount(0);

    await expect(page.getByText("1 order waiting to sync")).toBeVisible();
    await expect(page.getByRole("button", { name: "Sync now" })).toBeDisabled();

    await context.setOffline(false);
    await expect(app.toast("1 offline order sent")).toBeVisible();
    await expect(page.getByText(/waiting to sync/)).toHaveCount(0);
  });

  test("queued sales are kept in IndexedDB across reloads", async ({ page, context }) => {
    await context.setOffline(true);
    await products(page).first().click();
    await cart(page)
      .getByRole("button", { name: /^Charge/ })
      .click();
    await page.getByRole("dialog").getByRole("button", { name: "Done" }).click();
    await products(page).nth(1).click();
    await cart(page)
      .getByRole("button", { name: /^Charge/ })
      .click();
    await page.getByRole("dialog").getByRole("button", { name: "Done" }).click();
    await expect(page.getByText("2 orders waiting to sync")).toBeVisible();

    const storedOrders = () =>
      page.evaluate(
        () =>
          new Promise<number>((resolve, reject) => {
            const open = indexedDB.open("sandrone");
            open.onerror = () => reject(open.error);
            open.onsuccess = () => {
              const read = open.result
                .transaction("keyval")
                .objectStore("keyval")
                .get("sandrone-order-queue");
              read.onsuccess = () => {
                const value = read.result as string | undefined;
                resolve(
                  value
                    ? (JSON.parse(value) as { state: { orders: unknown[] } }).state.orders.length
                    : 0,
                );
              };
              read.onerror = () => reject(read.error);
            };
          }),
      );
    expect(await storedOrders()).toBe(2);

    // Back online, a reload reads the queue from IndexedDB and sends it.
    await context.setOffline(false);
    await page.reload();
    await expect(products(page).first()).toBeVisible();
    await expect(page.getByText(/waiting to sync/)).toHaveCount(0);
    await expect.poll(storedOrders).toBe(0);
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

  test("exports the period as an Excel workbook and a PDF report", async ({ app, page }) => {
    await app.signIn("manager");
    await app.goto("/dashboard?range=7d");
    await expect(page.locator(".recharts-area-curve")).toHaveCount(1);

    const download = async (format: RegExp) => {
      await page.getByRole("button", { name: "Export" }).click();
      const [file] = await Promise.all([
        page.waitForEvent("download"),
        page.getByRole("menuitem", { name: format }).click(),
      ]);
      return {
        name: file.suggestedFilename(),
        bytes: await readFile((await file.path()) ?? ""),
      };
    };

    const xlsx = await download(/Excel/);
    expect(xlsx.name).toMatch(/^dashboard-7d-\d{4}-\d{2}-\d{2}\.xlsx$/);
    const zip = xlsx.bytes.toString("latin1");
    expect(zip.startsWith("PK")).toBe(true);
    // Three sheets: summary, daily revenue, sales by category.
    expect(zip).toContain("xl/worksheets/sheet3.xml");

    const pdf = await download(/PDF/);
    expect(pdf.name).toMatch(/^dashboard-7d-.*\.pdf$/);
    const text = pdf.bytes.toString("latin1");
    for (const heading of ["Dashboard report", "Summary", "Daily revenue", "Sales by category"]) {
      expect(text).toContain(`(${heading})`);
    }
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
