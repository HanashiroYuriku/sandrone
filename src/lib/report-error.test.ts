import { afterEach, describe, expect, it, vi } from "vitest";

import { reportError, setErrorReporter } from "@/lib/report-error";

afterEach(() => setErrorReporter(null));

describe("reportError", () => {
  it("logs to the console by default", () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const error = new Error("boom");
    reportError(error, { source: "test" });
    expect(log).toHaveBeenCalledExactlyOnceWith(error, { source: "test" });
  });

  it("sends errors to the configured reporter", () => {
    const reporter = vi.fn();
    setErrorReporter(reporter);
    reportError("bad", { id: 1 });
    expect(reporter).toHaveBeenCalledExactlyOnceWith("bad", { id: 1 });
  });

  it("never throws, even when the reporter does", () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    setErrorReporter(() => {
      throw new Error("tracker down");
    });
    expect(() => reportError(new Error("original"))).not.toThrow();
    expect(log).toHaveBeenCalledOnce();
  });
});
