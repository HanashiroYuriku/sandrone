import { z } from "zod";

import { itemCategorySchema } from "@/features/items/schemas";
import { dataSchema } from "@/lib/schemas";

export const DASHBOARD_RANGES = ["7d", "30d", "90d"] as const;
export const dashboardRangeSchema = z.enum(DASHBOARD_RANGES);
export type DashboardRange = z.infer<typeof dashboardRangeSchema>;

export const RANGE_DAYS: Record<DashboardRange, number> = { "7d": 7, "30d": 30, "90d": 90 };

/** A figure for the selected period and the same-length period before it. */
const metricSchema = z.object({ value: z.number(), previous: z.number() });

export const dashboardSummarySchema = z.object({
  range: dashboardRangeSchema,
  kpis: z.object({
    /** Net sales, before tax. */
    revenue: metricSchema,
    orders: metricSchema,
    averageOrderValue: metricSchema,
    itemsSold: metricSchema,
  }),
  /** One entry per day, oldest first, including days without sales. */
  daily: z.array(
    z.object({
      /** Local calendar date, `YYYY-MM-DD`. */
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      revenue: z.number(),
      orders: z.number().int(),
    }),
  ),
  /** Net sales per category, highest first. */
  salesByCategory: z.array(z.object({ category: itemCategorySchema, revenue: z.number() })),
});

export const dashboardSummaryResponseSchema = dataSchema(dashboardSummarySchema);

export type DashboardSummary = z.infer<typeof dashboardSummarySchema>;
export type DashboardMetric = DashboardSummary["kpis"]["revenue"];
