import { readFile } from "node:fs/promises";

import type { Page } from "@playwright/test";

import { expect, test } from "./fixtures";

/** The "1–10 of 128" range under the table. */
const range = (page: Page) => page.getByText(/^\d+–\d+ of \d+$|^No rows$/);
const rows = (page: Page) => page.locator("tbody tr");
const column = (page: Page, index: number) =>
  page.locator(`tbody tr td:nth-child(${index})`).allInnerTexts();

test.beforeEach(async ({ app, page }) => {
  await app.signIn("manager");
  await app.goto("/items");
  await expect(range(page)).toHaveText("1–10 of 128");
});

test("first page, default sort, clean URL", async ({ app, page }) => {
  await expect(rows(page)).toHaveCount(10);
  const sorted = page.locator("th[aria-sort]");
  await expect(sorted).toHaveAttribute("aria-sort", "descending");
  await expect(sorted).toContainText("Updated");
  expect(app.searchParams().has("page")).toBe(false);
  expect(app.searchParams().has("sort")).toBe(false);
});

test("pagination goes to ?page=2", async ({ app, page }) => {
  await page.getByRole("button", { name: "Next page" }).click();
  await app.expectParam("page", "2");
  await expect(range(page)).toHaveText("11–20 of 128");
  await expect(page.getByRole("button", { name: "Previous page" })).toBeEnabled();
});

test("search is debounced, goes to the URL and resets the page", async ({ app, page }) => {
  await page.getByRole("button", { name: "Next page" }).click();
  await app.expectParam("page", "2");

  const search = page.getByRole("searchbox", { name: "Search name or SKU" });
  await search.pressSequentially("kopi", { delay: 30 });
  expect(app.searchParams().get("q")).toBeNull();
  await app.expectParam("q", "kopi");
  expect(app.searchParams().has("page")).toBe(false);

  await expect
    .poll(async () => (await column(page, 3)).every((name) => /kopi/i.test(name)))
    .toBe(true);
});

test("faceted filter, reload and reset", async ({ app, page }) => {
  await page.getByRole("button", { name: /^Status filter/ }).click();
  await page.getByRole("option", { name: /Active/ }).click();
  await page.keyboard.press("Escape");
  await app.expectParam("status", "active");
  await expect
    .poll(async () => (await column(page, 5)).every((status) => status.trim() === "Active"))
    .toBe(true);

  await page.getByRole("searchbox", { name: "Search name or SKU" }).fill("kopi");
  await app.expectParam("q", "kopi");
  await expect
    .poll(async () => (await column(page, 3)).every((name) => /kopi/i.test(name)))
    .toBe(true);
  const filtered = await range(page).innerText();

  await page.reload();
  await expect(range(page)).toHaveText(filtered);
  await expect(page.getByRole("searchbox", { name: "Search name or SKU" })).toHaveValue("kopi");
  await expect(page.getByRole("button", { name: /^Status filter/ })).toContainText("Active");

  await page.getByRole("button", { name: "Reset" }).click();
  await app.expectParam("q", null);
  await app.expectParam("status", null);
  await expect(range(page)).toHaveText("1–10 of 128");
  await expect(page.getByRole("searchbox", { name: "Search name or SKU" })).toHaveValue("");
});

test("sorting from the column menu", async ({ app, page }) => {
  await page.getByRole("button", { name: /^Price/ }).click();
  await page.getByRole("menuitem", { name: "Ascending" }).click();
  await app.expectParam("sort", "price");
  await expect
    .poll(async () => {
      const prices = (await column(page, 6)).map((price) => Number(price.replace(/\D/g, "")));
      return prices.every((price, index) => index === 0 || (prices[index - 1] ?? 0) <= price);
    })
    .toBe(true);
});

test("page size and column visibility", async ({ app, page }) => {
  await page.getByRole("combobox", { name: "Rows per page" }).click();
  await page.getByRole("option", { name: "20" }).click();
  await app.expectParam("perPage", "20");
  await expect(rows(page)).toHaveCount(20);

  await page.getByRole("button", { name: /View|Columns/ }).click();
  await page.getByRole("menuitemcheckbox", { name: "SKU" }).click();
  await page.keyboard.press("Escape");
  await expect(page.locator("thead")).not.toContainText("SKU");
});

test("a page past the end goes to the last page", async ({ app }) => {
  await app.goto("/items?page=99");
  await app.expectParam("page", "13");
});

test("a search without matches shows No results", async ({ app, page }) => {
  await app.goto("/items?q=zzzz-nothing");
  await expect(page.getByText("No results")).toBeVisible();
});

test("selection, bulk action bar and CSV exports", async ({ app, page }) => {
  await page.getByRole("checkbox", { name: "Select row" }).nth(0).click();
  await page.getByRole("checkbox", { name: "Select row" }).nth(1).click();
  const bar = page.getByRole("toolbar", { name: "Bulk actions" });
  await expect(bar).toContainText("2 selected");

  const [selected] = await Promise.all([
    page.waitForEvent("download"),
    bar.getByRole("button", { name: "Export", exact: true }).click(),
  ]);
  expect(selected.suggestedFilename()).toMatch(/^items-selected-\d{4}-\d{2}-\d{2}\.csv$/);
  const selectedCsv = await readFile((await selected.path()) ?? "", "utf8");
  const lines = selectedCsv.replace(/^﻿/, "").split("\r\n");
  expect(lines[0]).toBe("SKU,Name,Category,Status,Price,Stock,Updated at");
  expect(lines).toHaveLength(3);

  await page.getByRole("button", { name: "Next page" }).click();
  await app.expectParam("page", "2");
  await expect(bar).toHaveCount(0);

  const [all] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Export" }).first().click(),
  ]);
  const allCsv = await readFile((await all.path()) ?? "", "utf8");
  expect(allCsv.startsWith("﻿")).toBe(true);
  expect(allCsv.split("\r\n")).toHaveLength(129);
});
