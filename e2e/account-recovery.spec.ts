import { ACCOUNTS, expect, test } from "./fixtures";

test.describe("password reset", () => {
  test("request a link, set a new password, sign in with it", async ({ app, page }) => {
    await app.goto("/forgot-password");
    await page.getByLabel("Email").fill(ACCOUNTS.cashier.email);
    await page.getByRole("button", { name: "Send reset link" }).click();
    await expect(page.getByText("Check your inbox")).toBeVisible();

    // The mock "delivers" the email to a demo mailbox on the same screen.
    await page.getByRole("link", { name: "Open the reset link" }).click();
    await app.expectPath("/reset-password");
    expect(app.searchParams().get("token")).toMatch(/^mock-reset-/);

    await page.getByLabel("New password", { exact: true }).fill("Seleniasync-2026");
    await page.getByLabel("Confirm new password").fill("Seleniasync-2025");
    await page.getByRole("button", { name: "Set new password" }).click();
    await expect(page.getByText("The passwords don't match.")).toBeVisible();

    await page.getByLabel("Confirm new password").fill("Seleniasync-2026");
    await page.getByRole("button", { name: "Set new password" }).click();
    await expect(page.getByText("Password changed")).toBeVisible();
    await page.getByRole("link", { name: "Go to sign in" }).click();
    await app.expectPath("/login");

    // The old password no longer works; the new one does.
    await page.getByLabel("Email").fill(ACCOUNTS.cashier.email);
    await page.getByLabel("Password", { exact: true }).fill("password");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page.getByText("Incorrect email or password.")).toBeVisible();
    await page.getByLabel("Password", { exact: true }).fill("Seleniasync-2026");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect.poll(() => new URL(page.url()).pathname).not.toMatch(/^\/login/);
  });

  test("a used or unknown token is refused", async ({ app, page }) => {
    await app.goto("/reset-password?token=mock-reset-unknown");
    await page.getByLabel("New password", { exact: true }).fill("Seleniasync-2026");
    await page.getByLabel("Confirm new password").fill("Seleniasync-2026");
    await page.getByRole("button", { name: "Set new password" }).click();
    await expect(page.getByText("This link is invalid or has expired.")).toBeVisible();
  });

  test("a link without a token offers a new one", async ({ app, page }) => {
    await app.goto("/reset-password");
    await expect(page.getByText("Link not valid")).toBeVisible();
    await page.getByRole("link", { name: "Request a new link" }).click();
    await app.expectPath("/forgot-password");
  });
});

test.describe("email verification", () => {
  test("verifies a token once", async ({ app, page }) => {
    await app.goto("/verify-email?token=mock-verify-abc");
    await expect(page.getByText("Email verified")).toBeVisible();

    await page.reload();
    await expect(page.getByText("Couldn't verify your email")).toBeVisible();
    await expect(page.getByText("already been used")).toBeVisible();
  });

  test("works while signed in", async ({ app, page }) => {
    await app.signIn("manager");
    await app.goto("/verify-email?token=mock-verify-signed-in");
    await expect(page.getByText("Email verified")).toBeVisible();
    await app.expectPath("/verify-email");
  });

  test("a link without a token explains what to do", async ({ app, page }) => {
    await app.goto("/verify-email");
    await expect(page.getByText("Open the link from the email again.")).toBeVisible();
  });
});
