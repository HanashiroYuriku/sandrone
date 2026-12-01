import writeXlsxFile, {
  type Cell,
  type Row,
  type Sheet,
  type SheetData,
} from "write-excel-file/browser";

import {
  isNumericType,
  toDate,
  toWallClockDate,
  type ExportColumn,
  type ExportOptions,
  type ReportSection,
  type ExportValueType,
} from "@/lib/export";

/**
 * Excel export with real cell types: numbers and amounts stay numbers (they sum and sort
 * in Excel), dates are Excel dates in the site's time zone, the header row is bold and
 * stays visible while scrolling. Loaded on demand by `exportRows`.
 */

/** Excel number formats. Currency shows "Rp 12.500" in an Indonesian Excel. */
const FORMATS: Partial<Record<ExportValueType, string>> = {
  currency: '"Rp" #,##0',
  percent: "0.0%",
  date: "dd mmm yyyy",
  datetime: "dd mmm yyyy hh:mm",
};

const HEADER_STYLE = {
  fontWeight: "bold",
  backgroundColor: "#F4F4F5",
  bottomBorderStyle: "thin",
  bottomBorderColor: "#D4D4D8",
} as const;

/** Excel sheet names: max 31 characters, none of `\ / ? * [ ] :`. */
export function toSheetName(title: string | undefined): string {
  const name = (title ?? "Sheet1")
    .replace(/[\\/?*[\]:]/g, " ")
    .trim()
    .slice(0, 31);
  return name || "Sheet1";
}

export function toXlsxCell(value: unknown, type: ExportValueType = "text"): Cell {
  if (value === null || value === undefined || value === "") return null;

  if (isNumericType(type) && typeof value === "number" && Number.isFinite(value)) {
    const format = FORMATS[type] ?? (Number.isInteger(value) ? "#,##0" : "#,##0.00");
    return { value, type: Number, format };
  }
  if (type === "date" || type === "datetime") {
    const date = toDate(value);
    if (date) return { value: toWallClockDate(date), type: Date, format: FORMATS[type] };
  }
  if (typeof value === "boolean") return { value, type: Boolean };
  // Typed as text, so a value such as "=SUM(A1)" is shown, never run as a formula.
  return { value: value instanceof Date ? value.toISOString() : String(value), type: String };
}

/** Column width in characters: the longest of header and values, within limits. */
function fitWidth<T>(column: ExportColumn<T>, rows: readonly T[]): number {
  if (column.width) return column.width;
  const sample = rows.slice(0, 200).map((row) => {
    const value = column.value(row);
    if (column.type === "currency") return 14;
    if (column.type === "datetime") return 18;
    if (column.type === "date") return 12;
    return value === null || value === undefined ? 0 : String(value).length;
  });
  return Math.min(50, Math.max(8, column.header.length + 2, ...sample.map((length) => length + 2)));
}

export function toXlsxSheet<T>(rows: readonly T[], columns: readonly ExportColumn<T>[]) {
  const header: Row = columns.map((column) => ({
    value: column.header,
    ...HEADER_STYLE,
    align: isNumericType(column.type) ? "right" : "left",
  }));
  const body: Row[] = rows.map((row) =>
    columns.map((column) => toXlsxCell(column.value(row), column.type)),
  );
  const data: SheetData = [header, ...body];
  return { data, widths: columns.map((column) => ({ width: fitWidth(column, rows) })) };
}

export async function buildXlsxBlob<T>(
  rows: readonly T[],
  columns: readonly ExportColumn<T>[],
  options: ExportOptions,
): Promise<Blob> {
  const { data, widths } = toXlsxSheet(rows, columns);
  return writeXlsxFile(data, {
    sheet: toSheetName(options.title),
    columns: widths,
    stickyRowsCount: 1,
  }).toBlob();
}

/** Sheet names must be unique in a workbook: repeats get " 2", " 3"… */
function uniqueSheetNames(titles: readonly string[]): string[] {
  const used = new Set<string>();
  return titles.map((title) => {
    const base = toSheetName(title);
    let name = base;
    for (let index = 2; used.has(name.toLowerCase()); index += 1) {
      const suffix = ` ${index}`;
      name = `${base.slice(0, 31 - suffix.length)}${suffix}`;
    }
    used.add(name.toLowerCase());
    return name;
  });
}

/** A workbook with one sheet per report section. */
export async function buildXlsxReportBlob(sections: readonly ReportSection[]): Promise<Blob> {
  const names = uniqueSheetNames(sections.map((section) => section.title));
  const sheets: Sheet<Blob>[] = sections.map((section, index) => {
    const { data, widths } = toXlsxSheet(section.rows, section.columns);
    return { data, sheet: names[index], columns: widths, stickyRowsCount: 1 };
  });
  return writeXlsxFile(sheets).toBlob();
}
