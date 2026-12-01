import { readFile } from "node:fs/promises";

import type { Locator, Page } from "@playwright/test";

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

/** Opens an Export menu, picks a format and returns the downloaded file. */
async function download(page: Page, menu: Locator, format: RegExp) {
  await menu.click();
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("menuitem", { name: format }).click(),
  ]);
  return { name: file.suggestedFilename(), bytes: await readFile((await file.path()) ?? "") };
}

test("selection, bulk action bar and exports", async ({ app, page }) => {
  await page.getByRole("checkbox", { name: "Select row" }).nth(0).click();
  await page.getByRole("checkbox", { name: "Select row" }).nth(1).click();
  const bar = page.getByRole("toolbar", { name: "Bulk actions" });
  await expect(bar).toContainText("2 selected");
  const barExport = bar.getByRole("button", { name: "Export", exact: true });

  const csv = await download(page, barExport, /CSV/);
  expect(csv.name).toMatch(/^items-selected-\d{4}-\d{2}-\d{2}\.csv$/);
  const lines = csv.bytes
    .toString("utf8")
    .replace(/^\uFEFF/, "")
    .split("\r\n");
  expect(lines[0]).toBe("SKU,Name,Category,Status,Price,Stock,Updated at");
  expect(lines).toHaveLength(3);

  const xlsx = await download(page, barExport, /Excel/);
  expect(xlsx.name).toMatch(/^items-selected-.*\.xlsx$/);
  // An .xlsx file is a ZIP package.
  expect(xlsx.bytes.subarray(0, 2).toString("latin1")).toBe("PK");

  const pdf = await download(page, barExport, /PDF/);
  expect(pdf.name).toMatch(/^items-selected-.*\.pdf$/);
  expect(pdf.bytes.subarray(0, 5).toString("latin1")).toBe("%PDF-");

  await page.getByRole("button", { name: "Next page" }).click();
  await app.expectParam("page", "2");
  await expect(bar).toHaveCount(0);

  // The toolbar exports every matching row, not just the page.
  const toolbarExport = page.getByRole("button", { name: "Export" }).first();
  const all = await download(page, toolbarExport, /CSV/);
  const allCsv = all.bytes.toString("utf8");
  expect(allCsv.startsWith("\uFEFF")).toBe(true);
  expect(allCsv.split("\r\n")).toHaveLength(129);

  const report = await download(page, toolbarExport, /PDF/);
  const text = report.bytes.toString("latin1");
  expect(text.startsWith("%PDF-")).toBe(true);
  // 128 rows in landscape A4: several pages, numbered in the footer.
  expect(text).toMatch(/\(Page 1 of [2-9]\)/);
  await expect(app.toast("Exported 128 items")).toBeVisible();
});
