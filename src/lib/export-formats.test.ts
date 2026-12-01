import { describe, expect, it } from "vitest";

import { formatExportValue, reportSection, toWallClockDate, type ExportColumn } from "@/lib/export";
import { buildPdfBlob, buildPdfReportBlob, toPdfTable } from "@/lib/export-pdf";
import {
  buildXlsxBlob,
  buildXlsxReportBlob,
  toSheetName,
  toXlsxCell,
  toXlsxSheet,
} from "@/lib/export-xlsx";

interface Row {
  name: string;
  price: number;
  stock: number | null;
  updatedAt: string;
}

const rows: Row[] = [
  { name: "Kopi Susu", price: 18_000, stock: 12, updatedAt: "2026-12-01T03:55:00.000Z" },
  { name: "=HYPERLINK(1)", price: 1_654_500, stock: null, updatedAt: "2026-11-30T17:30:00.000Z" },
];

const columns: ExportColumn<Row>[] = [
  { header: "Name", value: (row) => row.name },
  { header: "Price", value: (row) => row.price, type: "currency" },
  { header: "Stock", value: (row) => row.stock, type: "number" },
  { header: "Updated at", value: (row) => row.updatedAt, type: "datetime" },
];

describe("formatExportValue", () => {
  it("formats amounts, numbers and dates for the site locale, with plain spaces", () => {
    expect(formatExportValue(18_000, "currency")).toBe("Rp 18.000");
    expect(formatExportValue(1_234_567, "number")).toBe("1.234.567");
    // 03:55 UTC is 10:55 in Jakarta.
    expect(formatExportValue("2026-12-01T03:55:00.000Z", "datetime")).toBe("1 Des 2026, 10.55");
    expect(formatExportValue("2026-12-01T03:55:00.000Z", "date")).toBe("1 Des 2026");
  });

  it("returns empty text for missing values and keeps unparseable input", () => {
    expect(formatExportValue(null, "currency")).toBe("");
    expect(formatExportValue("", "text")).toBe("");
    expect(formatExportValue("not a date", "date")).toBe("not a date");
  });
});

describe("toWallClockDate", () => {
  it("moves the Jakarta wall-clock time into the UTC fields", () => {
    const local = toWallClockDate(new Date("2026-11-30T17:30:00.000Z"), "Asia/Jakarta");
    // 17:30 UTC on the 30th is 00:30 on 1 December in Jakarta.
    expect(local.toISOString()).toBe("2026-12-01T00:30:00.000Z");
  });
});

describe("Excel cells", () => {
  it("keeps numbers and amounts numeric, with a display format", () => {
    expect(toXlsxCell(18_000, "currency")).toEqual({
      value: 18_000,
      type: Number,
      format: '"Rp" #,##0',
    });
    expect(toXlsxCell(12, "number")).toEqual({ value: 12, type: Number, format: "#,##0" });
    expect(toXlsxCell(1.5, "number")).toEqual({ value: 1.5, type: Number, format: "#,##0.00" });
  });

  it("writes dates as Excel dates in the site's time zone", () => {
    expect(toXlsxCell("2026-12-01T03:55:00.000Z", "datetime")).toEqual({
      value: new Date("2026-12-01T10:55:00.000Z"),
      type: Date,
      format: "dd mmm yyyy hh:mm",
    });
  });

  it("writes formula-like text as text and empty values as empty cells", () => {
    expect(toXlsxCell("=SUM(A1)")).toEqual({ value: "=SUM(A1)", type: String });
    expect(toXlsxCell(null, "number")).toBeNull();
    expect(toXlsxCell("", "text")).toBeNull();
  });

  it("builds a bold header row and fitted column widths", () => {
    const { data, widths } = toXlsxSheet(rows, columns);
    expect(data).toHaveLength(3);
    expect(data[0]?.[1]).toMatchObject({ value: "Price", fontWeight: "bold", align: "right" });
    expect(widths.every(({ width }) => width >= 8 && width <= 50)).toBe(true);
  });

  it("makes a valid sheet name", () => {
    expect(toSheetName("Sales: Q4/2026 [draft]")).toBe("Sales  Q4 2026  draft");
    expect(toSheetName("x".repeat(40))).toHaveLength(31);
    expect(toSheetName(undefined)).toBe("Sheet1");
    expect(toSheetName("::")).toBe("Sheet1");
  });
});

describe("PDF table", () => {
  it("formats every cell and right-aligns numeric columns", () => {
    const { head, body, columnStyles } = toPdfTable(rows, columns);
    expect(head).toEqual([
      [
        { content: "Name", styles: { halign: "left" } },
        { content: "Price", styles: { halign: "right" } },
        { content: "Stock", styles: { halign: "right" } },
        { content: "Updated at", styles: { halign: "left" } },
      ],
    ]);
    expect(body[0]).toEqual(["Kopi Susu", "Rp 18.000", "12", "1 Des 2026, 10.55"]);
    expect(body[1]?.[2]).toBe("");
    expect(columnStyles).toEqual({
      0: { halign: "left" },
      1: { halign: "right" },
      2: { halign: "right" },
      3: { halign: "left" },
    });
  });
});

describe("generated files", () => {
  it("writes an .xlsx (a ZIP package) with the sheet inside", async () => {
    const blob = await buildXlsxBlob(rows, columns, { filename: "items", title: "Items" });
    const bytes = new Uint8Array(await blob.arrayBuffer());
    expect(String.fromCharCode(bytes[0] ?? 0, bytes[1] ?? 0)).toBe("PK");
    expect(bytes.length).toBeGreaterThan(1000);
  });

  it("writes a PDF with the title and the rows", async () => {
    const blob = await buildPdfBlob(rows, columns, {
      filename: "items",
      title: "Items",
      subtitle: "2 items",
    });
    const text = new TextDecoder("latin1").decode(await blob.arrayBuffer());
    expect(text.startsWith("%PDF-")).toBe(true);
    expect(text).toContain("(Items)");
    expect(text).toContain("(Kopi Susu)");
    // Footer in the default language ("id" when no browser is around).
    expect(text).toContain("(Halaman 1 dari 1)");
  });
});

describe("percent values", () => {
  it("are fractions: Excel keeps the number, PDF shows a percentage", () => {
    expect(toXlsxCell(0.124, "percent")).toEqual({ value: 0.124, type: Number, format: "0.0%" });
    expect(formatExportValue(0.124, "percent")).toBe("12,4%");
  });
});

describe("reports", () => {
  const summary = reportSection(
    "Summary",
    [{ name: "Orders", value: 12 }],
    [
      { header: "Metric", value: (row: { name: string; value: number }) => row.name },
      {
        header: "Value",
        value: (row: { name: string; value: number }) => row.value,
        type: "number",
      },
    ],
  );

  it("resolve every cell once, in column order", () => {
    expect(summary.rows).toEqual([["Orders", 12]]);
    expect(summary.columns.map((column) => column.value(["a", 1]))).toEqual(["a", 1]);
  });

  it("write one Excel sheet per section, with unique names", async () => {
    const blob = await buildXlsxReportBlob([
      summary,
      summary,
      reportSection("Daily", rows, columns),
    ]);
    const text = new TextDecoder("latin1").decode(await blob.arrayBuffer());
    expect(text.startsWith("PK")).toBe(true);
    // Sheet parts are listed by name in the ZIP directory.
    expect(text).toContain("xl/worksheets/sheet3.xml");
    expect(text).not.toContain("xl/worksheets/sheet4.xml");
  });

  it("put every section under its own heading in the PDF", async () => {
    const blob = await buildPdfReportBlob([summary, reportSection("Daily", rows, columns)], {
      filename: "report",
      title: "Dashboard report",
    });
    const text = new TextDecoder("latin1").decode(await blob.arrayBuffer());
    expect(text).toContain("(Dashboard report)");
    expect(text).toContain("(Summary)");
    expect(text).toContain("(Daily)");
    expect(text).toContain("(Kopi Susu)");
  });
});
