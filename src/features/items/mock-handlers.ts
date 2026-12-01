import { requireMockPermission } from "@/features/auth/mock-handlers";
import { ITEM_EXPORT_LIMIT } from "@/features/items/api";
import {
  bulkDeleteSchema,
  ITEM_CATEGORIES,
  ITEM_FILTER_KEYS,
  ITEM_SORT_FIELDS,
  itemFormSchema,
  type Item,
  type ItemCategory,
  type ItemFormValues,
  type ItemStatus,
} from "@/features/items/schemas";
import { parseListQuery } from "@/lib/list-query";
import { mockError, mockJson, mockNoContent, type MockHandler } from "@/mocks/mock-fetch";
import { createRandom, mockValidationError, mockZodError } from "@/mocks/utils";
import type { PaginatedResponse } from "@/types/api";

/* -------------------------------------------------------------------------- */
/* Seed data: generated from a fixed seed, so every visitor sees the same list */
/* -------------------------------------------------------------------------- */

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
  const used = new Map<string, number>();
  // Two random picks can collide; number the repeats so every demo item is distinct.
  const uniqueName = (name: string) => {
    const count = (used.get(name) ?? 0) + 1;
    used.set(name, count);
    return count === 1 ? name : `${name} ${count}`;
  };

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
      name: uniqueName(`${pick(names)} ${pick(VARIANTS)}`),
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

/** The mock "database", changed in place by the handlers below and by kiosk checkout. It resets on a full page reload. */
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
  {
    method: "GET",
    path: "/items/:id",
    handle: ({ request, params }) => {
      const auth = requireMockPermission(request, "items.read");
      if (auth instanceof Response) return auth;
      const item = mockItems.find((candidate) => candidate.id === params.id);
      return item ? mockJson({ data: item }) : notFound();
    },
  },
  {
    method: "POST",
    path: "/items",
    handle: async ({ request, body }) => {
      const auth = requireMockPermission(request, "items.create");
      if (auth instanceof Response) return auth;
      const parsed = itemFormSchema.safeParse(await body());
      if (!parsed.success) return mockZodError(parsed.error);
      const conflict = skuConflict(parsed.data);
      if (conflict) return conflict;

      const now = new Date().toISOString();
      const item: Item = {
        // Not crypto.randomUUID(): it only exists on HTTPS and localhost.
        id: `item-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
        ...parsed.data,
        createdAt: now,
        updatedAt: now,
      };
      mockItems.unshift(item);
      return mockJson({ data: item }, 201);
    },
  },
  {
    method: "PATCH",
    path: "/items/:id",
    handle: async ({ request, params, body }) => {
      const auth = requireMockPermission(request, "items.update");
      if (auth instanceof Response) return auth;
      const index = mockItems.findIndex((candidate) => candidate.id === params.id);
      const current = mockItems[index];
      if (!current) return notFound();
      const parsed = itemFormSchema.safeParse(await body());
      if (!parsed.success) return mockZodError(parsed.error);
      const conflict = skuConflict(parsed.data, current.id);
      if (conflict) return conflict;

      const item: Item = { ...current, ...parsed.data, updatedAt: new Date().toISOString() };
      mockItems[index] = item;
      return mockJson({ data: item });
    },
  },
  {
    method: "DELETE",
    path: "/items/:id",
    handle: ({ request, params }) => {
      const auth = requireMockPermission(request, "items.delete");
      if (auth instanceof Response) return auth;
      const index = mockItems.findIndex((candidate) => candidate.id === params.id);
      if (index === -1) return notFound();
      mockItems.splice(index, 1);
      return mockNoContent();
    },
  },
  {
    method: "POST",
    path: "/items/bulk-delete",
    handle: async ({ request, body }) => {
      const auth = requireMockPermission(request, "items.delete");
      if (auth instanceof Response) return auth;
      const parsed = bulkDeleteSchema.safeParse(await body());
      if (!parsed.success) return mockZodError(parsed.error);
      const ids = new Set(parsed.data.ids);
      for (let index = mockItems.length - 1; index >= 0; index -= 1) {
        if (ids.has(mockItems[index]?.id ?? "")) mockItems.splice(index, 1);
      }
      return mockNoContent();
    },
  },
];

function notFound(): Response {
  return mockError(404, "This item no longer exists.", { code: "NOT_FOUND" });
}

/** SKUs are unique: the kind of rule only the server can check, shown on the SKU field. */
function skuConflict(values: ItemFormValues, ownId?: string): Response | undefined {
  const taken = mockItems.some((item) => item.sku === values.sku && item.id !== ownId);
  return taken ? mockValidationError({ sku: ["Another item already uses this SKU."] }) : undefined;
}
