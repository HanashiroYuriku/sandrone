import { requireMockPermission } from "@/features/auth/mock-handlers";
import { ITEM_EXPORT_LIMIT } from "@/features/items/api";
import {
  ITEM_CATEGORIES,
  ITEM_FILTER_KEYS,
  ITEM_SORT_FIELDS,
  type Item,
  type ItemCategory,
  type ItemStatus,
} from "@/features/items/schemas";
import { parseListQuery } from "@/lib/list-query";
import { mockJson, type MockHandler } from "@/mocks/mock-fetch";
import type { PaginatedResponse } from "@/types/api";

/* -------------------------------------------------------------------------- */
/* Seed data: generated from a fixed seed, so every visitor sees the same list */
/* -------------------------------------------------------------------------- */

function createRandom(seed: number) {
  // mulberry32: tiny, fast and good enough for demo data.
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const CATALOG: Record<ItemCategory, { names: string[]; price: [number, number] }> = {
  food: {
    names: [
      "Nasi Goreng",
      "Mie Ayam",
      "Roti Bakar",
      "Croissant",
      "Pisang Goreng",
      "Sandwich",
      "Donat",
    ],
    price: [12_000, 45_000],
  },
  beverage: {
    names: [
      "Kopi Susu",
      "Es Teh",
      "Cokelat Panas",
      "Matcha Latte",
      "Americano",
      "Jus Jeruk",
      "Cappuccino",
    ],
    price: [8_000, 38_000],
  },
  merchandise: {
    names: ["Tumbler", "Tote Bag", "Kaos", "Mug Keramik", "Gantungan Kunci", "Biji Kopi 250g"],
    price: [25_000, 180_000],
  },
  service: {
    names: ["Catering Kantor", "Sewa Ruang Rapat", "Kelas Barista", "Paket Ulang Tahun"],
    price: [150_000, 2_500_000],
  },
};

const VARIANTS = ["Regular", "Large", "Spesial", "Mini", "Original", "Premium"];
const SEED_COUNT = 128;
const SEED_NOW = Date.UTC(2026, 10, 30, 9, 0, 0);
const DAY_MS = 86_400_000;

function seedItems(): Item[] {
  const random = createRandom(20_261_130);
  const pick = <T>(list: readonly T[]): T => list[Math.floor(random() * list.length)] as T;
  const items: Item[] = [];

  for (let index = 0; index < SEED_COUNT; index += 1) {
    const category = pick(ITEM_CATEGORIES);
    const { names, price } = CATALOG[category];
    const [min, max] = price;
    const roll = random();
    const status: ItemStatus = roll < 0.7 ? "active" : roll < 0.88 ? "draft" : "archived";
    const createdAt = SEED_NOW - Math.floor(random() * 365) * DAY_MS;
    const updatedAt = Math.min(SEED_NOW, createdAt + Math.floor(random() * 120) * DAY_MS);

    items.push({
      id: `item-${String(index + 1).padStart(4, "0")}`,
      sku: `${category.slice(0, 3).toUpperCase()}-${String(1000 + index * 7).padStart(5, "0")}`,
      name: `${pick(names)} ${pick(VARIANTS)}`,
      category,
      status,
      // Round to Rp 500, like real menu prices.
      price: Math.round((min + random() * (max - min)) / 500) * 500,
      stock: category === "service" ? 0 : Math.floor(random() * 240),
      createdAt: new Date(createdAt).toISOString(),
      updatedAt: new Date(updatedAt).toISOString(),
    });
  }
  return items;
}

/** The mock "database". Phase 5's create/edit/delete handlers change it in place. */
export const mockItems: Item[] = seedItems();

/* -------------------------------------------------------------------------- */
/* Helpers                                                                     */
/* -------------------------------------------------------------------------- */

function compare(a: Item, b: Item, field: (typeof ITEM_SORT_FIELDS)[number]): number {
  const left = a[field];
  const right = b[field];
  if (typeof left === "number" && typeof right === "number") return left - right;
  return String(left).localeCompare(String(right), "id-ID", { sensitivity: "base" });
}

function isSortField(field: string): field is (typeof ITEM_SORT_FIELDS)[number] {
  return (ITEM_SORT_FIELDS as readonly string[]).includes(field);
}

/* -------------------------------------------------------------------------- */
/* Handlers                                                                    */
/* -------------------------------------------------------------------------- */

export const itemMockHandlers: MockHandler[] = [
  {
    method: "GET",
    path: "/items",
    handle: (context) => {
      const auth = requireMockPermission(context.request, "items.read");
      if (auth instanceof Response) return auth;

      const { page, pageSize, search, sort, filters } = parseListQuery(context.query, {
        filterKeys: ITEM_FILTER_KEYS,
        maxPageSize: ITEM_EXPORT_LIMIT,
      });

      const term = search.toLocaleLowerCase("id-ID");
      let rows = mockItems.filter((item) => {
        if (term && !`${item.name} ${item.sku}`.toLocaleLowerCase("id-ID").includes(term)) {
          return false;
        }
        return Object.entries(filters).every(([field, values]) =>
          values.includes(String(item[field as keyof Item])),
        );
      });

      const sortFields = sort.filter((item) => isSortField(item.id));
      if (sortFields.length > 0) {
        rows = rows.toSorted((a, b) => {
          for (const { id, desc } of sortFields) {
            if (!isSortField(id)) continue;
            const result = compare(a, b, id);
            if (result !== 0) return desc ? -result : result;
          }
          return a.id.localeCompare(b.id);
        });
      } else {
        rows = rows.toSorted((a, b) => b.createdAt.localeCompare(a.createdAt));
      }

      const total = rows.length;
      const pageCount = Math.ceil(total / pageSize);
      const start = (page - 1) * pageSize;
      const body: PaginatedResponse<Item> = {
        data: rows.slice(start, start + pageSize),
        meta: { page, pageSize, total, pageCount },
      };
      return mockJson(body);
    },
  },
];
