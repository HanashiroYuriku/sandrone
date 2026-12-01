import { describe, expect, it } from "vitest";

import { parseListQuery, parseSort, serializeSort, toListQuery } from "@/lib/list-query";

describe("sort", () => {
  it("serializes with a - prefix for descending", () => {
    expect(
      serializeSort([
        { id: "updatedAt", desc: true },
        { id: "name", desc: false },
      ]),
    ).toBe("-updatedAt,name");
  });

  it("parses back, skipping empty tokens and a lone -", () => {
    expect(parseSort("-updatedAt, name,,-")).toEqual([
      { id: "updatedAt", desc: true },
      { id: "name", desc: false },
    ]);
    expect(parseSort(null)).toEqual([]);
    expect(parseSort("")).toEqual([]);
  });
});

describe("toListQuery", () => {
  it("builds one param per field, filters comma-joined", () => {
    expect(
      toListQuery({
        page: 2,
        pageSize: 20,
        search: "  kopi ",
        sort: [{ id: "price", desc: true }],
        filters: { status: ["active", "draft"], category: [] },
      }),
    ).toEqual({ page: 2, pageSize: 20, search: "kopi", sort: "-price", status: "active,draft" });
  });

  it("leaves out an empty search and sort", () => {
    expect(toListQuery({ page: 1, pageSize: 10, search: "  ", sort: [] })).toEqual({
      page: 1,
      pageSize: 10,
      search: undefined,
      sort: undefined,
    });
  });
});

describe("parseListQuery", () => {
  it("reads what toListQuery wrote", () => {
    const query = new URLSearchParams(
      "page=3&pageSize=50&search=teh&sort=-stock,name&status=active,archived&other=x",
    );
    expect(parseListQuery(query, { filterKeys: ["status", "category"] })).toEqual({
      page: 3,
      pageSize: 50,
      search: "teh",
      sort: [
        { id: "stock", desc: true },
        { id: "name", desc: false },
      ],
      filters: { status: ["active", "archived"] },
    });
  });

  it("falls back to defaults for missing or invalid numbers", () => {
    const result = parseListQuery(new URLSearchParams("page=-1&pageSize=abc"), {
      defaultPageSize: 25,
    });
    expect(result.page).toBe(1);
    expect(result.pageSize).toBe(25);
  });

  it("caps the page size", () => {
    expect(
      parseListQuery(new URLSearchParams("pageSize=5000"), { maxPageSize: 100 }).pageSize,
    ).toBe(100);
  });
});
