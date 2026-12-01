import { describe, expect, it } from "vitest";

import { computeTotals, TAX_RATE } from "@/features/kiosk/pricing";

describe("computeTotals", () => {
  it("sums lines and adds tax", () => {
    const totals = computeTotals([
      { price: 12_500, quantity: 2 },
      { price: 22_500, quantity: 1 },
    ]);
    expect(totals).toEqual({
      subtotal: 47_500,
      tax: Math.round(47_500 * TAX_RATE),
      total: 47_500 + Math.round(47_500 * TAX_RATE),
      itemCount: 3,
    });
  });

  it("rounds tax to whole rupiah", () => {
    // 11% of 12.345 is 1.357,95
    expect(computeTotals([{ price: 12_345, quantity: 1 }]).tax).toBe(1_358);
  });

  it("returns zeros for an empty cart", () => {
    expect(computeTotals([])).toEqual({ subtotal: 0, tax: 0, total: 0, itemCount: 0 });
  });
});
