import { describe, expect, it } from "vitest";

import { buildDashboardReport } from "@/features/dashboard/report";
import type { DashboardSummary } from "@/features/dashboard/schemas";
import { createTranslator } from "@/lib/i18n/translate";

const summary: DashboardSummary = {
  range: "7d",
  kpis: {
    revenue: { value: 1_500_000, previous: 1_000_000 },
    orders: { value: 30, previous: 0 },
    averageOrderValue: { value: 50_000, previous: 40_000 },
    itemsSold: { value: 75, previous: 100 },
  },
  daily: [
    { date: "2026-11-25", revenue: 200_000, orders: 4 },
    { date: "2026-12-01", revenue: 300_000, orders: 6 },
  ],
  salesByCategory: [
    { category: "beverage", revenue: 900_000 },
    { category: "food", revenue: 600_000 },
  ],
};

const en = { t: createTranslator("en"), intlLocale: "en-ID" };
const id = { t: createTranslator("id"), intlLocale: "id-ID" };

describe("buildDashboardReport", () => {
  it("has a summary, the daily revenue and the categories, in the given language", () => {
    const { sections, options } = buildDashboardReport(summary, en);
    expect(sections.map((section) => section.title)).toEqual([
      "Summary",
      "Daily revenue",
      "Sales by category",
    ]);
    expect(options.title).toBe("Dashboard report");
    expect(options.filename).toMatch(/^dashboard-7d-\d{4}-\d{2}-\d{2}$/);
    expect(options.subtitle).toBe("Period: 25 Nov 2026 – 1 Dec 2026");

    const indonesian = buildDashboardReport(summary, id);
    expect(indonesian.sections[0]?.title).toBe("Ringkasan");
    expect(indonesian.sections[2]?.rows[0]?.[0]).toBe("Minuman");
    expect(indonesian.options.subtitle).toBe("Periode: 25 Nov 2026 – 1 Des 2026");
  });

  it("compares each KPI with the previous period", () => {
    const [summarySection] = buildDashboardReport(summary, en).sections;
    expect(summarySection?.rows).toEqual([
      ["Revenue (Rp)", 1_500_000, 1_000_000, 0.5],
      // No previous orders: no change to report.
      ["Orders", 30, 0, null],
      ["Average order (Rp)", 50_000, 40_000, 0.25],
      ["Items sold", 75, 100, -0.25],
    ]);
  });

  it("keeps amounts as numbers and adds each category's share", () => {
    const { sections } = buildDashboardReport(summary, en);
    expect(sections[1]?.rows[0]).toEqual(["2026-11-25T12:00:00", 4, 200_000]);
    expect(sections[2]?.rows).toEqual([
      ["Beverage", 900_000, 0.6],
      ["Food", 600_000, 0.4],
    ]);
    expect(sections[2]?.columns.map((column) => column.type)).toEqual([
      undefined,
      "currency",
      "percent",
    ]);
  });
});
