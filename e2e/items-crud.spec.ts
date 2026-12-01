import type { Page } from "@playwright/test";

import { expect, test } from "./fixtures";

const range = (page: Page) => page.getByText(/^\d+–\d+ of \d+$|^No rows$/);

test.describe("as a manager", () => {
  test.beforeEach(async ({ app, page }) => {
    await app.signIn("manager");
    await app.goto("/items");
    await expect(range(page)).toHaveText("1–10 of 128");
  });

  test("create, edit and delete an item", async ({ app, page }) => {
    const existingSku = (await page.locator("tbody tr td:nth-child(2)").first().innerText()).trim();

    await page.getByRole("button", { name: "New item" }).first().click();
    await app.expectParam("item", "new");
    const sheet = page.getByRole("dialog", { name: "New item" });

    // Client-side rules.
    await sheet.getByRole("button", { name: "Create item" }).click();
    await expect(sheet.getByText("Enter a name of at least 2 characters.")).toBeVisible();
    await expect(sheet.getByText("Enter a price.")).toBeVisible();

    // A rule only the server knows: the SKU is taken. The error lands on the field.
    await sheet.getByLabel("Name").fill("Es Kopi Seleniasync");
    await sheet.getByLabel("SKU").fill(existingSku);
    await sheet.getByLabel("Price (Rp)").fill("23000");
    await sheet.getByLabel("Stock").fill("15");
    await sheet.getByRole("button", { name: "Create item" }).click();
    await expect(sheet.getByText("Another item already uses this SKU.")).toBeVisible();
    await expect(sheet.getByLabel("SKU")).toHaveAttribute("aria-invalid", "true");

    await sheet.getByLabel("SKU").fill("bev-seleniasync");
    await sheet.getByRole("combobox", { name: "Status" }).click();
    await page.getByRole("option", { name: "Active" }).click();
    await sheet.getByRole("button", { name: "Create item" }).click();
    await expect(app.toast("Item created")).toBeVisible();
    await app.expectParam("item", null);
    await expect(range(page)).toHaveText("1–10 of 129");

    await page.getByRole("searchbox", { name: "Search name or SKU" }).fill("Seleniasync");
    await expect(range(page)).toHaveText("1–1 of 1");
    const row = page.locator("tbody tr").first();
    await expect(row).toContainText("BEV-SELENIASYNC");

    await row.getByRole("button", { name: /Actions for/ }).click();
    await page.getByRole("menuitem", { name: "Edit" }).click();
    const edit = page.getByRole("dialog", { name: "Edit item" });
    await expect(edit.getByLabel("Name")).toHaveValue("Es Kopi Seleniasync");
    await edit.getByLabel("Price (Rp)").fill("25000");
    await edit.getByRole("button", { name: "Save changes" }).click();
    await expect(app.toast("Changes saved")).toBeVisible();
    await expect(row).toContainText(/Rp\s25\.000/);

    await row.getByRole("button", { name: /Actions for/ }).click();
    await page.getByRole("menuitem", { name: "Delete" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
    await expect(app.toast("Item deleted")).toBeVisible();
    await expect(range(page)).toHaveText("No rows");
  });

  test("bulk delete asks first and clears the selection", async ({ app, page }) => {
    await page.getByRole("checkbox", { name: "Select row" }).nth(0).click();
    await page.getByRole("checkbox", { name: "Select row" }).nth(1).click();
    const bar = page.getByRole("toolbar", { name: "Bulk actions" });
    await bar.getByRole("button", { name: "Delete" }).click();
    await expect(page.getByRole("alertdialog")).toContainText("Delete 2 items?");
    await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
    await expect(app.toast("Items deleted")).toBeVisible();
    await expect(range(page)).toHaveText("1–10 of 126");
    await expect(bar).toHaveCount(0);
  });

  test("the edit sheet opens from a link and closes with Escape", async ({ app, page }) => {
    await app.goto("/items?item=item-0001");
    const edit = page.getByRole("dialog", { name: "Edit item" });
    await expect(edit.getByLabel("Name")).not.toHaveValue("");
    await page.keyboard.press("Escape");
    await app.expectParam("item", null);
  });
});

test.describe("as a cashier", () => {
  test("can read but not change items", async ({ app, page }) => {
    await app.signIn("cashier");
    await app.goto("/items");
    await expect(range(page)).toHaveText("1–10 of 128");
    await expect(page.getByRole("button", { name: "New item" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /Actions for/ })).toHaveCount(0);

    await app.goto("/items?item=new");
    await expect(range(page)).toHaveText("1–10 of 128");
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });
});
