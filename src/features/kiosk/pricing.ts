/**
 * Order totals, shared by the cart (what the customer sees) and the mock backend (what
 * gets charged), so both always agree. A real backend prices the order itself; keep the
 * client copy in step with it.
 */

/** Indonesian VAT (PPN). Set to 0 if prices already include tax. */
export const TAX_RATE = 0.11;

export interface PricedLine {
  price: number;
  quantity: number;
}

export interface OrderTotals {
  subtotal: number;
  tax: number;
  total: number;
  itemCount: number;
}

export function computeTotals(lines: readonly PricedLine[]): OrderTotals {
  const subtotal = lines.reduce((sum, line) => sum + line.price * line.quantity, 0);
  // Rupiah has no minor unit in practice: round tax to whole rupiah.
  const tax = Math.round(subtotal * TAX_RATE);
  const itemCount = lines.reduce((sum, line) => sum + line.quantity, 0);
  return { subtotal, tax, total: subtotal + tax, itemCount };
}
