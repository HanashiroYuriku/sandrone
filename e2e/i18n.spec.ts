import { expect, test } from "./fixtures";

test.describe("browser in Indonesian", () => {
  test.use({ locale: "id-ID" });

  test("the app follows the browser language", async ({ app, page }) => {
    await app.goto("/login");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Masuk");
    await expect(page.locator("html")).toHaveAttribute("lang", "id-ID");

    // Validation messages are translated too.
    await page.getByRole("button", { name: "Masuk", exact: true }).click();
    await expect(page.getByText("Masukkan alamat email yang valid.")).toBeVisible();

    await app.signIn("manager");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Dasbor");
    await expect.poll(() => page.title()).toBe("Dasbor · Sandrone");
    await expect(page.locator('[data-sidebar="content"]')).toContainText("Barang");
  });

  test("tables and formats use Indonesian", async ({ app, page }) => {
    await app.signIn("manager");
    await app.goto("/items");
    await expect(page.getByText(/^1–10 dari 128$/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Halaman berikutnya" })).toBeVisible();
    // Dates use Indonesian month names.
    await expect(page.locator("tbody time").first()).toHaveText(
      /\d+ (Jan|Feb|Mar|Apr|Mei|Jun|Jul|Agu|Sep|Okt|Nov|Des) \d{4}/,
    );
  });
});

test.describe("switching language", () => {
  test.use({ locale: "en-US" });

  test("from the user menu, remembered after a reload", async ({ app, page }) => {
    await app.signIn("manager");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Dashboard");

    await page.getByRole("button", { name: /manager@seleniasync\.com/ }).click();
    await page.getByRole("menuitem", { name: "Language" }).click();
    await page.getByRole("menuitemradio", { name: "Bahasa Indonesia" }).click();

    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Dasbor");
    await expect(page.locator("html")).toHaveAttribute("lang", "id-ID");

    await page.reload();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Dasbor");

    // "Automatic" goes back to the browser's language (English here).
    await page.getByRole("button", { name: /manager@seleniasync\.com/ }).click();
    await page.getByRole("menuitem", { name: "Bahasa" }).click();
    await page.getByRole("menuitemradio", { name: "Otomatis (browser)" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Dashboard");
  });

  test("from the sign-in page", async ({ app, page }) => {
    await app.goto("/login");
    await page.getByRole("button", { name: /^Change language/ }).click();
    await page.getByRole("menuitemradio", { name: "Bahasa Indonesia" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Masuk");
    await expect(page.getByLabel("Kata sandi", { exact: true })).toBeVisible();
  });

  test("from the command palette", async ({ app, page }) => {
    await app.signIn("manager");
    await page.keyboard.press("Control+k");
    await page.keyboard.type("bahasa indonesia");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Dasbor");
  });
});
