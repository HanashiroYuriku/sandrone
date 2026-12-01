import { jsPDF } from "jspdf";
import { autoTable, type CellInput } from "jspdf-autotable";

import { siteConfig } from "@/config/site";
import {
  formatExportValue,
  isNumericType,
  type ExportColumn,
  type ExportOptions,
} from "@/lib/export";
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

export async function buildPdfBlob<T>(
  rows: readonly T[],
  columns: readonly ExportColumn<T>[],
  options: ExportOptions,
): Promise<Blob> {
  // Wide tables read better across the page.
  const doc = new jsPDF({
    orientation: columns.length > 5 ? "landscape" : "portrait",
    unit: "pt",
    format: "a4",
  });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  let y = MARGIN;
  doc.setTextColor(...TEXT_COLOR);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text(options.title ?? siteConfig.name, MARGIN, y + 12);
  y += 24;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(...MUTED_COLOR);
  const meta = [options.subtitle, `Exported ${formatDateTime(new Date())}`]
    .filter(Boolean)
    .join(" · ")
    .replace(/[  ]/g, " ");
  const metaLines = doc.splitTextToSize(meta, pageWidth - MARGIN * 2) as string[];
  doc.text(metaLines, MARGIN, y + 6);
  y += metaLines.length * 11 + 10;

  const { head, body, columnStyles } = toPdfTable(rows, columns);
  autoTable(doc, {
    head,
    body,
    startY: y,
    margin: { left: MARGIN, right: MARGIN, top: MARGIN, bottom: MARGIN + 12 },
    showHead: "everyPage",
    theme: "plain",
    styles: { font: "helvetica", fontSize: 8, cellPadding: 4, textColor: TEXT_COLOR },
    headStyles: { fontStyle: "bold", fillColor: [244, 244, 245] },
    alternateRowStyles: { fillColor: [250, 250, 250] },
    columnStyles,
  });

  // Footers once the page count is known.
  const pageCount = doc.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    doc.setPage(page);
    doc.setFontSize(8);
    doc.setTextColor(...MUTED_COLOR);
    doc.text(siteConfig.name, MARGIN, pageHeight - MARGIN / 2);
    doc.text(`Page ${page} of ${pageCount}`, pageWidth - MARGIN, pageHeight - MARGIN / 2, {
      align: "right",
    });
  }

  return doc.output("blob");
}
