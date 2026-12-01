import { describe, expect, it, vi } from "vitest";
import type { UseFormSetError } from "react-hook-form";

import { ApiError } from "@/lib/api-client";
import { applyServerErrors, SERVER_ERROR_KEY } from "@/lib/form";

interface Values {
  email: string;
  password: string;
}

function setup() {
  const setError = vi.fn();
  return { setError, typed: setError as unknown as UseFormSetError<Values> };
}

describe("applyServerErrors", () => {
  it("puts field errors on their fields and focuses the first", () => {
    const { setError, typed } = setup();
    const error = new ApiError({
      status: 422,
      message: "Invalid",
      fieldErrors: { email: ["Taken", "Also bad"], password: ["Too short"] },
    });

    applyServerErrors(error, typed);

    expect(setError).toHaveBeenCalledTimes(2);
    expect(setError).toHaveBeenNthCalledWith(
      1,
      "email",
      { type: "server", message: "Taken" },
      { shouldFocus: true },
    );
    expect(setError).toHaveBeenNthCalledWith(
      2,
      "password",
      { type: "server", message: "Too short" },
      { shouldFocus: false },
    );
  });

  it("shows errors for fields the form doesn't render as the root message", () => {
    const { setError, typed } = setup();
    const error = new ApiError({
      status: 422,
      message: "Invalid",
      fieldErrors: { email: ["Taken"], tenant: ["Tenant is closed"] },
    });

    applyServerErrors(error, typed, { fields: ["email", "password"] });

    expect(setError).toHaveBeenCalledWith("email", expect.anything(), expect.anything());
    expect(setError).toHaveBeenCalledWith(SERVER_ERROR_KEY, {
      type: "server",
      message: "Tenant is closed",
    });
  });

  it("uses the error message when there are no field errors", () => {
    const { setError, typed } = setup();
    applyServerErrors(
      new ApiError({ status: 401, message: "Incorrect email or password." }),
      typed,
    );
    expect(setError).toHaveBeenCalledExactlyOnceWith(SERVER_ERROR_KEY, {
      type: "server",
      message: "Incorrect email or password.",
    });
  });

  it("handles errors that are not ApiErrors", () => {
    const { setError, typed } = setup();
    applyServerErrors(new TypeError("Failed to fetch"), typed);
    expect(setError).toHaveBeenCalledExactlyOnceWith(SERVER_ERROR_KEY, {
      type: "server",
      message: "Failed to fetch",
    });
  });

  it("renames server fields to form fields", () => {
    const { setError, typed } = setup();
    const error = new ApiError({
      status: 422,
      message: "Invalid",
      fieldErrors: { newPassword: ["Too short"] },
    });

    applyServerErrors(error, typed, { fields: ["password"], rename: { newPassword: "password" } });

    expect(setError).toHaveBeenCalledTimes(1);
    expect(setError).toHaveBeenCalledWith(
      "password",
      { type: "server", message: "Too short" },
      { shouldFocus: true },
    );
  });
});
