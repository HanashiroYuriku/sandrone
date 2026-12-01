import { formatDay } from "@/features/dashboard/format";
import type { DashboardMetric, DashboardSummary } from "@/features/dashboard/schemas";
import { ITEM_CATEGORY_LABELS } from "@/features/items/schemas";
import { datedFilename, reportSection, type ExportOptions, type ReportSection } from "@/lib/export";
import type { Translate } from "@/lib/i18n/translate";

interface SummaryRow {
  metric: string;
  metricValue: DashboardMetric;
}

/** Relative change, or null when there is nothing to compare with. */
function changeOf({ value, previous }: DashboardMetric): number | null {
  return previous === 0 ? null : (value - previous) / previous;
}

/**
 * The dashboard as a report: a summary of the KPIs against the previous period, the daily
 * revenue and the sales per category. Text and dates follow the given language (`t`,
 * `intlLocale`, from `useTranslations()`); amounts stay numbers, so the Excel version can be
 * summed and charted.
 */
export function buildDashboardReport(
  summary: DashboardSummary,
  { t, intlLocale }: { t: Translate; intlLocale: string },
): { sections: ReportSection[]; options: ExportOptions } {
  const { kpis, daily, salesByCategory } = summary;
  const total = salesByCategory.reduce((sum, entry) => sum + entry.revenue, 0);

  const summaryRows: SummaryRow[] = [
    { metric: `${t("dashboard.kpi.revenue")} (Rp)`, metricValue: kpis.revenue },
    { metric: t("dashboard.kpi.orders"), metricValue: kpis.orders },
    { metric: `${t("dashboard.kpi.averageOrder")} (Rp)`, metricValue: kpis.averageOrderValue },
    { metric: t("dashboard.kpi.itemsSold"), metricValue: kpis.itemsSold },
  ];

  const sections = [
    reportSection(t("dashboard.export.summary"), summaryRows, [
      { header: t("dashboard.export.metric"), value: (row) => row.metric, width: 24 },
      {
        header: t("dashboard.export.current"),
        value: (row) => row.metricValue.value,
        type: "number",
      },
      {
        header: t("dashboard.export.previous"),
        value: (row) => row.metricValue.previous,
        type: "number",
      },
      {
        header: t("dashboard.export.change"),
        value: (row) => changeOf(row.metricValue),
        type: "percent",
      },
    ]),
    reportSection(t("dashboard.revenueChart.table"), daily, [
      // Noon keeps the calendar day stable across time zones.
      { header: t("dashboard.columns.date"), value: (day) => `${day.date}T12:00:00`, type: "date" },
      { header: t("dashboard.kpi.orders"), value: (day) => day.orders, type: "number" },
      { header: t("dashboard.kpi.revenue"), value: (day) => day.revenue, type: "currency" },
    ]),
    reportSection(t("dashboard.categoryChart.title"), salesByCategory, [
      {
        header: t("items.fields.category"),
        value: (entry) => t(ITEM_CATEGORY_LABELS[entry.category]),
        width: 20,
      },
      { header: t("dashboard.kpi.revenue"), value: (entry) => entry.revenue, type: "currency" },
      {
        header: t("dashboard.columns.share"),
        value: (entry) => (total > 0 ? entry.revenue / total : 0),
        type: "percent",
      },
    ]),
  ];

  const first = daily[0]?.date;
  const last = daily.at(-1)?.date;
  return {
    sections,
    options: {
      filename: datedFilename(`dashboard-${summary.range}`),
      title: t("dashboard.export.title"),
      subtitle:
        first && last
          ? t("dashboard.export.period", {
              from: formatDay(first, { dateStyle: "medium", locale: intlLocale }),
              to: formatDay(last, { dateStyle: "medium", locale: intlLocale }),
            })
          : undefined,
    },
  };
}
