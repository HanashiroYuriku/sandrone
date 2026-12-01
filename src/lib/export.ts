import { siteConfig } from "@/config/site";
import type { MessageKey } from "@/lib/i18n/translate";
import { formatCurrency, formatDate, formatDateTime, formatNumber } from "@/lib/utils";

/**
 * Client-side file export: CSV, Excel (.xlsx) and PDF. Everything runs in the browser, so
 * it works in every build mode, including static exports. The Excel and PDF libraries are
 * loaded only when the user exports.
 *
 *   await exportRows("xlsx", items, itemExportColumns, { filename: "items", title: "Items" });
 */

export type ExportFormat = "csv" | "xlsx" | "pdf";

/** Message keys of the format names, for export menus. */
export const EXPORT_FORMAT_LABELS = {
  csv: "export.csv",
  xlsx: "export.xlsx",
  pdf: "export.pdf",
} as const satisfies Record<ExportFormat, MessageKey>;

/**
 * How a column's value is written. Excel keeps numbers and dates as real numbers and
 * dates (with a display format); PDF prints them formatted for the site locale; CSV
 * writes the raw value.
 */
/** `percent` values are fractions: 0.124 is written as 12,4%. */
export type ExportValueType = "text" | "number" | "currency" | "percent" | "date" | "datetime";

export interface ExportColumn<T> {
  header: string;
  /** The raw value: a number, a string, a Date or an ISO date string, or null. */
  value: (row: T) => unknown;
  /** Defaults to "text". */
  type?: ExportValueType;
  /** Width in characters (Excel) or relative weight (PDF). Defaults to a fit. */
  width?: number;
}

export interface ExportOptions {
  /** Without extension; the format adds it. */
  filename: string;
  /** Excel sheet name and PDF heading. */
  title?: string;
  /** A line under the PDF heading, e.g. the filters that were applied. */
  subtitle?: string;
}

/* -------------------------------------------------------------------------- */
/* Shared helpers                                                             */
/* -------------------------------------------------------------------------- */

export function isNumericType(type: ExportValueType | undefined): boolean {
  return type === "number" || type === "currency" || type === "percent";
}

export function toDate(value: unknown): Date | null {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  if (typeof value === "string" || typeof value === "number") {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  return null;
}

/**
 * The value as text for display (PDF), formatted for the site's locale, currency and time
 * zone. Intl's narrow and non-breaking spaces become plain spaces, which every PDF font has.
 */
export function formatExportValue(value: unknown, type: ExportValueType = "text"): string {
  if (value === null || value === undefined || value === "") return "";
  let text: string;
  switch (type) {
    case "currency":
      text = typeof value === "number" ? formatCurrency(value) : String(value);
      break;
    case "number":
      text = typeof value === "number" ? formatNumber(value) : String(value);
      break;
    case "percent":
      text =
        typeof value === "number"
          ? formatNumber(value, { style: "percent", maximumFractionDigits: 1 })
          : String(value);
      break;
    case "date":
    case "datetime": {
      const date = toDate(value);
      text = date ? (type === "date" ? formatDate(date) : formatDateTime(date)) : String(value);
      break;
    }
    default:
      text = value instanceof Date ? formatDateTime(value) : String(value);
  }
  return text.replace(/[  ]/g, " ");
}

/**
 * Excel stores dates without a time zone. This returns a Date whose UTC fields show the
 * wall-clock time in `timeZone`, so a sale at 10:55 in Jakarta reads 10:55 in the sheet,
 * wherever the file is opened.
 */
export function toWallClockDate(date: Date, timeZone: string = siteConfig.timeZone): Date {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    })
      .formatToParts(date)
      .map((part) => [part.type, part.value]),
  );
  return new Date(
    Date.UTC(
      Number(parts.year),
      Number(parts.month) - 1,
      Number(parts.day),
      Number(parts.hour),
      Number(parts.minute),
      Number(parts.second),
    ),
  );
}

function withExtension(filename: string, extension: string): string {
  return filename.toLowerCase().endsWith(`.${extension}`) ? filename : `${filename}.${extension}`;
}

/** `items-2026-12-01` style names, in the user's local date. */
export function datedFilename(base: string, date: Date = new Date()): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${base}-${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Saves a Blob through a temporary download link. Browser only. */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.style.display = "none";
  document.body.append(link);
  link.click();
  link.remove();
  // Revoke after the click has been handled, or some browsers cancel the download.
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

/* -------------------------------------------------------------------------- */
/* CSV                                                                         */
/* -------------------------------------------------------------------------- */

/** Cells starting with these are run as formulas by spreadsheet apps (CSV injection). */
const FORMULA_PREFIX = /^[=+\-@\t\r]/;

function toCsvCell(value: unknown, delimiter: string): string {
  if (value === null || value === undefined) return "";

  let text: string;
  if (value instanceof Date) {
    text = Number.isNaN(value.getTime()) ? "" : value.toISOString();
  } else if (typeof value === "string") {
    text = FORMULA_PREFIX.test(value) ? `'${value}` : value;
  } else if (typeof value === "number" || typeof value === "boolean" || typeof value === "bigint") {
    text = String(value);
  } else {
    text = JSON.stringify(value);
  }

  const needsQuotes =
    text.includes(delimiter) || text.includes('"') || text.includes("\n") || text.includes("\r");
  return needsQuotes ? `"${text.replaceAll('"', '""')}"` : text;
}

/** RFC 4180 CSV (CRLF line endings, quoted when needed). */
export function toCsv<T>(
  rows: readonly T[],
  columns: readonly ExportColumn<T>[],
  { delimiter = "," }: { delimiter?: string } = {},
): string {
  const lines = [
    columns.map((column) => toCsvCell(column.header, delimiter)).join(delimiter),
    ...rows.map((row) =>
      columns.map((column) => toCsvCell(column.value(row), delimiter)).join(delimiter),
    ),
  ];
  return lines.join("\r\n");
}

/**
 * Downloads rows as a CSV file. The UTF-8 byte order mark makes Excel read accents and
 * non-Latin text correctly. Use `delimiter: ";"` for Excel in locales (such as id-ID)
 * that use a comma as the decimal separator.
 */
export function exportCsv<T>(
  filename: string,
  rows: readonly T[],
  columns: readonly ExportColumn<T>[],
  options: { delimiter?: string } = {},
): void {
  const csv = toCsv(rows, columns, options);
  downloadBlob(
    new Blob(["﻿", csv], { type: "text/csv;charset=utf-8" }),
    withExtension(filename, "csv"),
  );
}

/* -------------------------------------------------------------------------- */
/* Any format                                                                  */
/* -------------------------------------------------------------------------- */

/**
 * Builds and downloads `rows` in `format`. The Excel and PDF writers are imported on
 * demand, so pages that never export don't download them.
 */
export async function exportRows<T>(
  format: ExportFormat,
  rows: readonly T[],
  columns: readonly ExportColumn<T>[],
  options: ExportOptions,
): Promise<void> {
  switch (format) {
    case "csv":
      exportCsv(options.filename, rows, columns);
      return;
    case "xlsx": {
      const { buildXlsxBlob } = await import("@/lib/export-xlsx");
      downloadBlob(
        await buildXlsxBlob(rows, columns, options),
        withExtension(options.filename, "xlsx"),
      );
      return;
    }
    case "pdf": {
      const { buildPdfBlob } = await import("@/lib/export-pdf");
      downloadBlob(
        await buildPdfBlob(rows, columns, options),
        withExtension(options.filename, "pdf"),
      );
      return;
    }
  }
}

/* -------------------------------------------------------------------------- */
/* Reports: several tables in one file                                         */
/* -------------------------------------------------------------------------- */

/** One table of a report. Build it with `reportSection`, which fixes the row type. */
export interface ReportSection {
  /** Sheet name in Excel, heading in the PDF. */
  title: string;
  rows: readonly unknown[][];
  columns: readonly ExportColumn<unknown[]>[];
}

/** Turns typed rows into a report section (cells resolved once, in column order). */
export function reportSection<T>(
  title: string,
  rows: readonly T[],
  columns: readonly ExportColumn<T>[],
): ReportSection {
  return {
    title,
    rows: rows.map((row) => columns.map((column) => column.value(row))),
    columns: columns.map(({ header, type, width }, index) => ({
      header,
      type,
      width,
      value: (cells: unknown[]) => cells[index],
    })),
  };
}

/**
 * Builds and downloads a multi-table report: an Excel workbook with one sheet per section,
 * or a PDF with each section under its own heading.
 */
export async function exportReport(
  format: Exclude<ExportFormat, "csv">,
  sections: readonly ReportSection[],
  options: ExportOptions,
): Promise<void> {
  if (format === "xlsx") {
    const { buildXlsxReportBlob } = await import("@/lib/export-xlsx");
    downloadBlob(await buildXlsxReportBlob(sections), withExtension(options.filename, "xlsx"));
    return;
  }
  const { buildPdfReportBlob } = await import("@/lib/export-pdf");
  downloadBlob(await buildPdfReportBlob(sections, options), withExtension(options.filename, "pdf"));
}
