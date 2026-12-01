"use client";

import { useQuery } from "@tanstack/react-query";
import { LayoutGridIcon } from "lucide-react";
import { parseAsStringLiteral, useQueryState } from "nuqs";

import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { ITEM_CATEGORIES, ITEM_CATEGORY_LABELS } from "@/features/items/schemas";
import { kioskQueries } from "@/features/kiosk/api";
import { ProductTile } from "@/features/kiosk/components/product-tile";
import { cn } from "@/lib/utils";

const CATEGORY_FILTERS = ["all", ...ITEM_CATEGORIES] as const;

const GRID = "grid grid-cols-[repeat(auto-fill,minmax(10.5rem,1fr))] gap-3";

/** Category tabs and the product tiles. The selected category is kept in `?category=`. */
export function ProductCatalog() {
  const query = useQuery({
    ...kioskQueries.products(),
    meta: { errorMessage: "Couldn't refresh the products" },
  });
  const [category, setCategory] = useQueryState(
    "category",
    parseAsStringLiteral(CATEGORY_FILTERS).withDefault("all"),
  );

  const products = (query.data ?? []).filter(
    (product) => category === "all" || product.category === category,
  );

  return (
    <div className="flex flex-col gap-4">
      <ToggleGroup
        type="single"
        variant="outline"
        value={category}
        onValueChange={(value) => {
          // Ignore the "deselect" a second tap on the active tab would cause.
          if (value) void setCategory(value === "all" ? null : (value as typeof category));
        }}
        aria-label="Category"
        className="scrollbar-none w-full justify-start overflow-x-auto"
      >
        {CATEGORY_FILTERS.map((value) => (
          <ToggleGroupItem key={value} value={value} className="touch-target px-4">
            {value === "all" ? "All" : ITEM_CATEGORY_LABELS[value]}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>

      {query.isPending ? (
        <div className={GRID} role="status" aria-label="Loading products">
          {Array.from({ length: 12 }, (_, index) => (
            <Skeleton key={index} className="h-32 rounded-xl" />
          ))}
        </div>
      ) : query.isError && !query.data ? (
        <ErrorState
          variant="bordered"
          title="Couldn't load the products"
          error={query.error}
          onRetry={() => void query.refetch()}
          retrying={query.isFetching}
        />
      ) : products.length === 0 ? (
        <EmptyState
          variant="bordered"
          icon={LayoutGridIcon}
          title="No products here"
          description="Active items from the catalog appear here as touch tiles."
        />
      ) : (
        <ul className={cn(GRID)} aria-label="Products">
          {products.map((product) => (
            <li key={product.id} className="grid">
              <ProductTile product={product} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
