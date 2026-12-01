import { requireMockPermission } from "@/features/auth/mock-handlers";
import { mockItems } from "@/features/items/mock-handlers";
import type { Item, ItemCategory } from "@/features/items/schemas";
import { computeTotals } from "@/features/kiosk/pricing";
import {
  checkoutSchema,
  PAYMENT_METHODS,
  type Order,
  type PaymentMethod,
  type Product,
} from "@/features/kiosk/schemas";
import { createId } from "@/lib/utils";
import { mockError, mockSuccess, type MockHandler } from "@/mocks/mock-fetch";
import { createRandom, mockZodError } from "@/mocks/utils";

/* -------------------------------------------------------------------------- */
/* Orders "table": seeded history plus everything sold at the kiosk           */
/* -------------------------------------------------------------------------- */

/** An order as stored: the receipt fields plus what the dashboard aggregates. */
export interface MockOrder extends Order {
  /** Net sales (before tax) per category. */
  salesByCategory: Partial<Record<ItemCategory, number>>;
}

const HISTORY_DAYS = 200;
const DAY_MS = 86_400_000;

function toProduct(item: Item): Product {
  return {
    id: item.id,
    sku: item.sku,
    name: item.name,
    category: item.category,
    price: item.price,
    stock: item.category === "service" ? null : item.stock,
  };
}

function isSellable(item: Item): boolean {
  return item.status === "active";
}

let orderSequence = 1000;
function nextOrderNumber(): string {
  orderSequence += 1;
  return `A-${orderSequence}`;
}

/**
 * Builds about 200 days of history ending now, relative to today's date so the
 * dashboard always has recent data. The seed makes it the same on every load.
 */
function seedOrders(): MockOrder[] {
  const random = createRandom(42_000);
  const catalog = mockItems.filter((item) => item.status !== "draft");
  // Customers mostly buy drinks and food; services are occasional.
  const weights: Record<ItemCategory, number> = {
    beverage: 0.52,
    food: 0.38,
    merchandise: 0.095,
    service: 0.005,
  };
  const byCategory = new Map<ItemCategory, Item[]>();
  for (const item of catalog) {
    byCategory.set(item.category, [...(byCategory.get(item.category) ?? []), item]);
  }
  const pickCategory = (): ItemCategory => {
    let roll = random();
    for (const [category, weight] of Object.entries(weights) as [ItemCategory, number][]) {
      roll -= weight;
      if (roll <= 0 && byCategory.has(category)) return category;
    }
    return "beverage";
  };

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const now = Date.now();
  const orders: MockOrder[] = [];

  for (let daysAgo = HISTORY_DAYS; daysAgo >= 0; daysAgo -= 1) {
    const dayStart = startOfToday.getTime() - daysAgo * DAY_MS;
    const weekday = new Date(dayStart).getDay();
    const weekend = weekday === 0 || weekday === 6;
    // Slow growth over the period, busier weekends, day-to-day noise.
    const growth = 1 + (HISTORY_DAYS - daysAgo) / HISTORY_DAYS / 2;
    const count = Math.round((22 + random() * 16) * growth * (weekend ? 1.35 : 1));

    for (let index = 0; index < count; index += 1) {
      // Opening hours 07:00–21:00.
      const createdAt = dayStart + (7 + random() * 14) * 3_600_000;
      if (createdAt > now) continue;

      const lines: { item: Item; quantity: number }[] = [];
      const lineCount = 1 + Math.floor(random() * 3);
      for (let line = 0; line < lineCount; line += 1) {
        const options = byCategory.get(pickCategory()) ?? catalog;
        const item = options[Math.floor(random() * options.length)];
        if (item) lines.push({ item, quantity: 1 + Math.floor(random() * 2) });
      }
      if (lines.length === 0) continue;

      const totals = computeTotals(
        lines.map(({ item, quantity }) => ({ price: item.price, quantity })),
      );
      const salesByCategory: MockOrder["salesByCategory"] = {};
      for (const { item, quantity } of lines) {
        salesByCategory[item.category] =
          (salesByCategory[item.category] ?? 0) + item.price * quantity;
      }
      orders.push({
        id: `order-${orders.length + 1}`,
        number: nextOrderNumber(),
        ...totals,
        paymentMethod: PAYMENT_METHODS[
          Math.floor(random() * PAYMENT_METHODS.length)
        ] as PaymentMethod,
        createdAt: new Date(createdAt).toISOString(),
        salesByCategory,
      });
    }
  }
  return orders.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

let orders: MockOrder[] | undefined;

/** Receipts by idempotency key, so a repeated POST /orders never sells twice. */
const ordersByKey = new Map<string, Order>();

/** Up to a week back, for orders sent late from an offline queue; never in the future. */
const MAX_PLACED_AT_AGE_MS = 7 * 86_400_000;
function acceptedPlacedAt(placedAt: string | undefined): string | undefined {
  if (!placedAt) return undefined;
  const age = Date.now() - Date.parse(placedAt);
  return age >= 0 && age <= MAX_PLACED_AT_AGE_MS ? placedAt : undefined;
}

/** All orders, oldest first. Seeded on first use. */
export function getMockOrders(): MockOrder[] {
  orders ??= seedOrders();
  return orders;
}

/* -------------------------------------------------------------------------- */
/* Handlers                                                                    */
/* -------------------------------------------------------------------------- */

export const kioskMockHandlers: MockHandler[] = [
  {
    method: "GET",
    path: "/kiosk/products",
    handle: ({ request }) => {
      const auth = requireMockPermission(request, "kiosk.access");
      if (auth instanceof Response) return auth;
      const products = mockItems
        .filter(isSellable)
        .map(toProduct)
        .sort((a, b) => a.name.localeCompare(b.name, "id-ID"));
      return mockSuccess(products);
    },
  },
  {
    method: "POST",
    path: "/orders",
    handle: async ({ request, body }) => {
      const auth = requireMockPermission(request, "kiosk.access");
      if (auth instanceof Response) return auth;

      // A repeated key (retry, offline queue, second tab) gets the original order back.
      const idempotencyKey = request.headers.get("Idempotency-Key");
      const earlier = idempotencyKey ? ordersByKey.get(idempotencyKey) : undefined;
      if (earlier) return mockSuccess(earlier);

      const parsed = checkoutSchema.safeParse(await body());
      if (!parsed.success) return mockZodError(parsed.error);

      // Check every line before changing anything, so a failed order sells nothing.
      const lines: { item: Item; quantity: number }[] = [];
      for (const { itemId, quantity } of parsed.data.lines) {
        const item = mockItems.find((candidate) => candidate.id === itemId);
        if (!item || !isSellable(item)) {
          return mockError(
            409,
            "An item in the cart is no longer for sale. Remove it and try again.",
            {
              code: "ITEM_UNAVAILABLE",
            },
          );
        }
        if (item.category !== "service" && item.stock < quantity) {
          return mockError(
            409,
            item.stock === 0
              ? `${item.name} just sold out.`
              : `Only ${item.stock} left of ${item.name}.`,
            { code: "OUT_OF_STOCK" },
          );
        }
        lines.push({ item, quantity });
      }

      // Seed the history first, so this order gets the next receipt number after it.
      const history = getMockOrders();
      const now = new Date().toISOString();
      const createdAt = acceptedPlacedAt(parsed.data.placedAt) ?? now;
      const salesByCategory: MockOrder["salesByCategory"] = {};
      for (const { item, quantity } of lines) {
        if (item.category !== "service") {
          item.stock -= quantity;
          item.updatedAt = now;
        }
        salesByCategory[item.category] =
          (salesByCategory[item.category] ?? 0) + item.price * quantity;
      }

      const totals = computeTotals(
        lines.map(({ item, quantity }) => ({ price: item.price, quantity })),
      );
      const order: MockOrder = {
        id: `order-${createId()}`,
        number: nextOrderNumber(),
        ...totals,
        paymentMethod: parsed.data.paymentMethod,
        createdAt,
        salesByCategory,
      };
      history.push(order);

      const { salesByCategory: _internal, ...receipt } = order;
      if (idempotencyKey) ordersByKey.set(idempotencyKey, receipt);
      return mockSuccess(receipt, { httpStatus: 201, message: "Order placed" });
    },
  },
];
