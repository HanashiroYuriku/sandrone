import { requireMockPermission } from "@/features/auth/mock-handlers";
import {
  dashboardRangeSchema,
  RANGE_DAYS,
  type DashboardSummary,
} from "@/features/dashboard/schemas";
import type { ItemCategory } from "@/features/items/schemas";
import { getMockOrders, type MockOrder } from "@/features/kiosk/mock-handlers";
import { mockJson, type MockHandler } from "@/mocks/mock-fetch";
import { mockValidationError } from "@/mocks/utils";

const DAY_MS = 86_400_000;

/** `YYYY-MM-DD` in the browser's local time, matching how the history was generated. */
function dateKey(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

interface Totals {
  revenue: number;
  orders: number;
  itemsSold: number;
}

function sum(orders: readonly MockOrder[]): Totals {
  return orders.reduce(
    (totals, order) => ({
      revenue: totals.revenue + order.subtotal,
      orders: totals.orders + 1,
      itemsSold: totals.itemsSold + order.itemCount,
    }),
    { revenue: 0, orders: 0, itemsSold: 0 },
  );
}

const average = (totals: Totals) =>
  totals.orders > 0 ? Math.round(totals.revenue / totals.orders) : 0;

export const dashboardMockHandlers: MockHandler[] = [
  {
    method: "GET",
    path: "/dashboard/summary",
    handle: ({ request, query }) => {
      const auth = requireMockPermission(request, "dashboard.read");
      if (auth instanceof Response) return auth;
      const range = dashboardRangeSchema.safeParse(query.get("range") ?? "30d");
      if (!range.success) return mockValidationError({ range: ["Use 7d, 30d or 90d."] });

      // The period ends today (inclusive) and starts `days - 1` days earlier.
      const days = RANGE_DAYS[range.data];
      const startOfToday = new Date();
      startOfToday.setHours(0, 0, 0, 0);
      const start = startOfToday.getTime() - (days - 1) * DAY_MS;
      const previousStart = start - days * DAY_MS;

      const current: MockOrder[] = [];
      const previous: MockOrder[] = [];
      for (const order of getMockOrders()) {
        const time = Date.parse(order.createdAt);
        if (time >= start) current.push(order);
        else if (time >= previousStart) previous.push(order);
      }

      const byDay = new Map<string, { revenue: number; orders: number }>();
      for (let offset = 0; offset < days; offset += 1) {
        byDay.set(dateKey(new Date(start + offset * DAY_MS)), { revenue: 0, orders: 0 });
      }
      const byCategory = new Map<ItemCategory, number>();
      for (const order of current) {
        const day = byDay.get(dateKey(new Date(order.createdAt)));
        if (day) {
          day.revenue += order.subtotal;
          day.orders += 1;
        }
        for (const [category, revenue] of Object.entries(order.salesByCategory)) {
          const key = category as ItemCategory;
          byCategory.set(key, (byCategory.get(key) ?? 0) + (revenue ?? 0));
        }
      }

      const now = sum(current);
      const before = sum(previous);
      const summary: DashboardSummary = {
        range: range.data,
        kpis: {
          revenue: { value: now.revenue, previous: before.revenue },
          orders: { value: now.orders, previous: before.orders },
          averageOrderValue: { value: average(now), previous: average(before) },
          itemsSold: { value: now.itemsSold, previous: before.itemsSold },
        },
        daily: [...byDay].map(([date, values]) => ({ date, ...values })),
        salesByCategory: [...byCategory]
          .map(([category, revenue]) => ({ category, revenue }))
          .sort((a, b) => b.revenue - a.revenue),
      };
      return mockJson({ data: summary });
    },
  },
];
