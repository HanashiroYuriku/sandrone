import { describe, expect, it } from "vitest";

import { datedFilename, toCsv, type ExportColumn } from "@/lib/export";

interface Row {
  name: string;
  price: number | null;
  note?: unknown;
}

const columns: ExportColumn<Row>[] = [
  { header: "Name", value: (row) => row.name },
  { header: "Price", value: (row) => row.price },
];

describe("toCsv", () => {
  it("writes a header and CRLF-separated rows", () => {
    expect(toCsv([{ name: "Kopi", price: 18000 }], columns)).toBe("Name,Price\r\nKopi,18000");
  });

  it("quotes cells with delimiters, quotes or line breaks", () => {
    const csv = toCsv([{ name: 'Teh "Manis", besar\nhangat', price: 1 }], columns);
    expect(csv.split("\r\n")[1]).toBe('"Teh ""Manis"", besar\nhangat",1');
  });

  it("writes empty cells for null and undefined", () => {
    expect(toCsv([{ name: "Gratis", price: null }], columns).split("\r\n")[1]).toBe("Gratis,");
  });

  it("neutralizes text that a spreadsheet would run as a formula", () => {
    const csv = toCsv(
      [
        { name: "=HYPERLINK(1)", price: -5 },
        { name: "@SUM(A1)", price: 0 },
      ],
      columns,
    );
    const [, first, second] = csv.split("\r\n");
    // Negative numbers stay numbers; only text is prefixed.
    expect(first).toBe("'=HYPERLINK(1),-5");
    expect(second).toBe("'@SUM(A1),0");
  });

  it("supports another delimiter", () => {
    expect(toCsv([{ name: "a;b", price: 1.5 }], columns, { delimiter: ";" })).toBe(
      'Name;Price\r\n"a;b";1.5',
    );
  });

  it("serializes dates as ISO strings and objects as JSON", () => {
    const csv = toCsv(
      [{ name: "x", price: 1, note: new Date("2026-12-01T00:00:00Z") }],
      [{ header: "Note", value: (row: Row) => row.note }],
    );
    expect(csv).toBe("Note\r\n2026-12-01T00:00:00.000Z");
    expect(
      toCsv(
        [{ name: "x", price: 1, note: { a: 1 } }],
        [{ header: "N", value: (r: Row) => r.note }],
      ),
    ).toBe('N\r\n"{""a"":1}"');
  });
});

describe("datedFilename", () => {
  it("appends the local date", () => {
    expect(datedFilename("items", new Date(2026, 0, 5))).toBe("items-2026-01-05");
  });
});
