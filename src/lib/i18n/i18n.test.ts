import { describe, expect, it } from "vitest";

import { matchLocale } from "@/lib/i18n/config";
import { messages } from "@/lib/i18n/messages";
import { createTranslator, isMessageKey, translateMessage } from "@/lib/i18n/translate";

const en = createTranslator("en");
const id = createTranslator("id");

describe("createTranslator", () => {
  it("looks up nested keys per language", () => {
    expect(en("items.title")).toBe("Items");
    expect(id("items.title")).toBe("Barang");
  });

  it("fills placeholders and formats numbers for the language", () => {
    expect(en("dataTable.range", { first: 1, last: 10, total: 1280 })).toBe("1–10 of 1.280");
    expect(id("dataTable.page", { page: 2, pages: 13 })).toBe("Halaman 2 dari 13");
    expect(en("items.delete.oneTitle", { name: "Kopi Susu" })).toBe("Delete Kopi Susu?");
  });

  it("picks the plural form from count", () => {
    expect(en("items.count", { count: 1 })).toBe("1 item");
    expect(en("items.count", { count: 3 })).toBe("3 items");
    // Indonesian has no grammatical plural: one form for every count.
    expect(id("items.count", { count: 1 })).toBe("1 barang");
    expect(id("items.count", { count: 3 })).toBe("3 barang");
  });

  it("leaves unknown placeholders visible", () => {
    expect(en("items.delete.oneTitle")).toBe("Delete {name}?");
  });

  it("returns the key itself for an unknown key", () => {
    // @ts-expect-error: not a message key
    expect(en("nope.missing")).toBe("nope.missing");
  });
});

describe("message keys", () => {
  it("recognizes leaves, not groups or plain text", () => {
    expect(isMessageKey("validation.email")).toBe(true);
    expect(isMessageKey("items.count")).toBe(true);
    expect(isMessageKey("items.fields")).toBe(false);
    expect(isMessageKey("Incorrect email or password.")).toBe(false);
  });

  it("translates keys and passes other text through", () => {
    expect(translateMessage(id, "validation.email")).toBe("Masukkan alamat email yang valid.");
    expect(translateMessage(id, "Server says no")).toBe("Server says no");
    expect(translateMessage(id, undefined)).toBeUndefined();
  });
});

/** Every leaf path of a dictionary, plural objects counted as one leaf. */
function leafPaths(node: unknown, prefix = ""): string[] {
  if (typeof node === "string") return [prefix];
  if (typeof node === "object" && node !== null && "other" in node) return [prefix];
  return Object.entries(node as Record<string, unknown>).flatMap(([key, value]) =>
    leafPaths(value, prefix ? `${prefix}.${key}` : key),
  );
}

describe("dictionaries", () => {
  it("have the same keys in every language", () => {
    const reference = leafPaths(messages.en).sort();
    for (const dictionary of Object.values(messages)) {
      expect(leafPaths(dictionary).sort()).toEqual(reference);
    }
  });

  it("keep the same placeholders in every language", () => {
    const placeholders = (text: unknown) =>
      JSON.stringify(text)
        .match(/\{\w+\}/g)
        ?.sort()
        .filter((value, index, all) => all.indexOf(value) === index) ?? [];
    const read = (dictionary: unknown, path: string) =>
      path
        .split(".")
        .reduce<unknown>((node, key) => (node as Record<string, unknown>)[key], dictionary);

    for (const path of leafPaths(messages.en)) {
      expect(placeholders(read(messages.id, path)), path).toEqual(
        placeholders(read(messages.en, path)),
      );
    }
  });
});

describe("matchLocale", () => {
  it("uses the first supported browser language", () => {
    expect(matchLocale(["id-ID", "en-US"], "en")).toBe("id");
    expect(matchLocale(["fr-FR", "en-GB"], "id")).toBe("en");
  });

  it("falls back when none is supported", () => {
    expect(matchLocale(["fr-FR", "de"], "id")).toBe("id");
    expect(matchLocale([], "en")).toBe("en");
  });
});
