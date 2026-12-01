import { jsPDF } from "jspdf";
import { autoTable, type CellInput } from "jspdf-autotable";

import { siteConfig } from "@/config/site";
import {
  formatExportValue,
  isNumericType,
  type ExportColumn,
  type ExportOptions,
  type ReportSection,
} from "@/lib/export";
import { translate } from "@/lib/i18n/translate";
import { formatDateTime } from "@/lib/utils";

/**
 * PDF export: an A4 table with a heading, the header row repeated on every page, numbers
 * right-aligned and "Page 1 of 3" footers. Loaded on demand by `exportRows`.
 *
 * The built-in PDF fonts (Helvetica) cover Latin text, Indonesian included. For other
 * scripts (Arabic, Chinese, Japanese…), embed a TTF font with `doc.addFileToVFS` and
 * `doc.addFont`, then set it in `styles.font`.
 */

const MARGIN = 36; // 0.5 inch
const TEXT_COLOR: [number, number, number] = [24, 24, 27];
const MUTED_COLOR: [number, number, number] = [113, 113, 122];

function alignment(column: Pick<ExportColumn<never>, "type">) {
  return isNumericType(column.type) ? ("right" as const) : ("left" as const);
}

export function toPdfTable<T>(rows: readonly T[], columns: readonly ExportColumn<T>[]) {
  // `columnStyles` only reach the body, so header cells carry their own alignment.
  const head: CellInput[][] = [
    columns.map((column) => ({
      content: column.header,
      styles: { halign: alignment(column) },
    })),
  ];
  const body: CellInput[][] = rows.map((row) =>
    columns.map((column) => formatExportValue(column.value(row), column.type)),
  );
  const columnStyles = Object.fromEntries(
    columns.map((column, index) => [index, { halign: alignment(column) }]),
  );
  return { head, body, columnStyles };
}

type Doc = InstanceType<typeof jsPDF>;

function createDocument(columnCount: number): Doc {
  // Wide tables read better across the page.
  return new jsPDF({
    orientation: columnCount > 5 ? "landscape" : "portrait",
    unit: "pt",
    format: "a4",
  });
}

/** Title and the "filters · exported at" line. Returns the y below them. */
function drawHeading(doc: Doc, options: ExportOptions): number {
  const pageWidth = doc.internal.pageSize.getWidth();
  let y = MARGIN;
  doc.setTextColor(...TEXT_COLOR);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text(options.title ?? siteConfig.name, MARGIN, y + 12);
  y += 24;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(...MUTED_COLOR);
  const meta = [
    options.subtitle,
    translate("export.exportedAt", { date: formatDateTime(new Date()) }),
  ]
    .filter(Boolean)
    .join(" · ")
    .replace(/[\u00A0\u202F]/g, " ");
  const metaLines = doc.splitTextToSize(meta, pageWidth - MARGIN * 2) as string[];
  doc.text(metaLines, MARGIN, y + 6);
  return y + metaLines.length * 11 + 10;
}

/** Draws one table from `startY`; returns the y below it (on the table's last page). */
function drawTable<T>(
  doc: Doc,
  rows: readonly T[],
  columns: readonly ExportColumn<T>[],
  startY: number,
): number {
  const { head, body, columnStyles } = toPdfTable(rows, columns);
  let endY = startY;
  autoTable(doc, {
    head,
    body,
    startY,
    margin: { left: MARGIN, right: MARGIN, top: MARGIN, bottom: MARGIN + 12 },
    showHead: "everyPage",
    theme: "plain",
    styles: { font: "helvetica", fontSize: 8, cellPadding: 4, textColor: TEXT_COLOR },
    headStyles: { fontStyle: "bold", fillColor: [244, 244, 245] },
    alternateRowStyles: { fillColor: [250, 250, 250] },
    columnStyles,
    didDrawPage: (data) => {
      endY = data.cursor?.y ?? endY;
    },
  });
  return endY;
}

/** "Sandrone" and "Page 1 of 3" on every page, once the page count is known. */
function drawFooters(doc: Doc): void {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const pageCount = doc.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    doc.setPage(page);
    doc.setFontSize(8);
    doc.setTextColor(...MUTED_COLOR);
    doc.text(siteConfig.name, MARGIN, pageHeight - MARGIN / 2);
    doc.text(
      translate("export.pageOf", { page, pages: pageCount }),
      pageWidth - MARGIN,
      pageHeight - MARGIN / 2,
      { align: "right" },
    );
  }
}

export async function buildPdfBlob<T>(
  rows: readonly T[],
  columns: readonly ExportColumn<T>[],
  options: ExportOptions,
): Promise<Blob> {
  const doc = createDocument(columns.length);
  drawTable(doc, rows, columns, drawHeading(doc, options));
  drawFooters(doc);
  return doc.output("blob");
}

/** Space a section heading and the first rows need before forcing a new page. */
const MIN_SECTION_SPACE = 90;

/** A report: the heading, then every section as a sub-heading and its table. */
export async function buildPdfReportBlob(
  sections: readonly ReportSection[],
  options: ExportOptions,
): Promise<Blob> {
  const widest = Math.max(0, ...sections.map((section) => section.columns.length));
  const doc = createDocument(widest);
  const pageHeight = doc.internal.pageSize.getHeight();
  let y = drawHeading(doc, options);

  for (const section of sections) {
    if (y > pageHeight - MARGIN - MIN_SECTION_SPACE) {
      doc.addPage();
      y = MARGIN;
    }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(...TEXT_COLOR);
    doc.text(section.title, MARGIN, y + 12);
    y = drawTable(doc, section.rows, section.columns, y + 20) + 18;
  }

  drawFooters(doc);
  return doc.output("blob");
}
