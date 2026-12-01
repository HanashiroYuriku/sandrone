/**
 * Client-side file export. CSV is built in; for real .xlsx files add a library such as
 * `exceljs` and reuse `downloadBlob`. Both work in every build mode (no server needed).
 */

export interface ExportColumn<T> {
  header: string;
  /** The raw value: numbers stay numbers, so spreadsheets can sum them. */
  value: (row: T) => unknown;
}

/** Cells starting with these are run as formulas by spreadsheet apps (CSV injection). */
const FORMULA_PREFIX = /^[=+\-@\t\r]/;

function toCell(value: unknown, delimiter: string): string {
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
    columns.map((column) => toCell(column.header, delimiter)).join(delimiter),
    ...rows.map((row) =>
      columns.map((column) => toCell(column.value(row), delimiter)).join(delimiter),
    ),
  ];
  return lines.join("\r\n");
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
  const name = filename.toLowerCase().endsWith(".csv") ? filename : `${filename}.csv`;
  downloadBlob(new Blob(["﻿", csv], { type: "text/csv;charset=utf-8" }), name);
}

/** `items-2026-12-01` style names, in the user's local date. */
export function datedFilename(base: string, date: Date = new Date()): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${base}-${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
