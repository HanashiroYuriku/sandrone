import { describe, expect, it } from "vitest";

import { itemFormSchema } from "@/features/items/schemas";

const valid = {
  sku: "bev-01042",
  name: "Kopi Susu",
  category: "beverage",
  status: "active",
  price: 18_000,
  stock: 12,
};

describe("itemFormSchema", () => {
  it("accepts a valid item and upper-cases the SKU", () => {
    expect(itemFormSchema.parse(valid)).toMatchObject({ sku: "BEV-01042", price: 18_000 });
  });

  it("reports an empty number input (null) with the field's own message key", () => {
    const result = itemFormSchema.safeParse({ ...valid, price: null, stock: null });
    expect(result.success).toBe(false);
    const messages = Object.fromEntries(
      (result.error?.issues ?? []).map((issue) => [issue.path.join("."), issue.message]),
    );
    expect(messages).toEqual({
      price: "validation.priceRequired",
      stock: "validation.stockRequired",
    });
  });

  it("rejects negative prices, fractional stock and bad SKUs", () => {
    const result = itemFormSchema.safeParse({ ...valid, price: -1, stock: 1.5, sku: "KOPI SUSU" });
    expect(result.error?.issues.map((issue) => issue.path.join("."))).toEqual([
      "sku",
      "price",
      "stock",
    ]);
  });
});
