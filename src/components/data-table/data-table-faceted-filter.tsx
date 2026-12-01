"use client";

import type { Column } from "@tanstack/react-table";
import { CheckIcon, CirclePlusIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import type { DataTableFilterOption } from "@/components/data-table/types";
import { cn } from "@/lib/utils";
import { useTranslations } from "@/lib/i18n/react";

/** Show a search box in the option list above this many options. */
const SEARCH_THRESHOLD = 7;
/** Above this many selected values, show a count instead of each value. */
const MAX_VISIBLE_BADGES = 2;

interface DataTableFacetedFilterProps<TData, TValue> {
  column: Column<TData, TValue>;
  title: string;
  options: readonly DataTableFilterOption[];
}

/** Multi-select filter button. Selected values go to the URL through the table state. */
export function DataTableFacetedFilter<TData, TValue>({
  column,
  title,
  options,
}: DataTableFacetedFilterProps<TData, TValue>) {
  const { t } = useTranslations();
  const raw = column.getFilterValue();
  const selected = new Set(Array.isArray(raw) ? raw.map(String) : []);
  const selectedOptions = options.filter((option) => selected.has(option.value));

  function toggle(value: string) {
    const next = new Set(selected);
    if (next.has(value)) next.delete(value);
    else next.add(value);
    // Keep the options' order in the URL, whatever the click order.
    const values = options.map((option) => option.value).filter((v) => next.has(v));
    column.setFilterValue(values.length > 0 ? values : undefined);
  }

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className="border-dashed">
          <CirclePlusIcon aria-hidden />
          {title}
          <span className="sr-only"> {t("dataTable.filter")}</span>
          {selected.size > 0 ? (
            <>
              <Separator orientation="vertical" className="mx-0.5 h-4" />
              <Badge variant="secondary" className="rounded-sm px-1 font-normal lg:hidden">
                {selected.size}
              </Badge>
              <span className="hidden gap-1 lg:flex">
                {selectedOptions.length > MAX_VISIBLE_BADGES ? (
                  <Badge variant="secondary" className="rounded-sm px-1 font-normal">
                    {t("dataTable.selected", { count: selected.size })}
                  </Badge>
                ) : (
                  selectedOptions.map((option) => (
                    <Badge
                      key={option.value}
                      variant="secondary"
                      className="rounded-sm px-1 font-normal"
                    >
                      {option.label}
                    </Badge>
                  ))
                )}
              </span>
            </>
          ) : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-56 p-0" align="start">
        <Command>
          {options.length > SEARCH_THRESHOLD ? <CommandInput placeholder={title} /> : null}
          <CommandList>
            <CommandEmpty>{t("dataTable.noOptions")}</CommandEmpty>
            <CommandGroup>
              {options.map((option) => {
                const isSelected = selected.has(option.value);
                const Icon = option.icon;
                return (
                  <CommandItem
                    key={option.value}
                    value={option.label}
                    onSelect={() => toggle(option.value)}
                  >
                    <span
                      aria-hidden
                      className={cn(
                        "flex size-4 items-center justify-center rounded-[4px] border border-input",
                        isSelected && "border-primary bg-primary text-primary-foreground",
                      )}
                    >
                      {isSelected ? <CheckIcon className="size-3 text-current" /> : null}
                    </span>
                    {Icon ? <Icon aria-hidden className="text-muted-foreground" /> : null}
                    <span>{option.label}</span>
                    {/* cmdk uses aria-selected for the highlighted item, so state goes in text. */}
                    {isSelected ? (
                      <span className="sr-only">{t("dataTable.optionSelected")}</span>
                    ) : null}
                  </CommandItem>
                );
              })}
            </CommandGroup>
            {selected.size > 0 ? (
              <>
                <CommandSeparator />
                <CommandGroup>
                  <CommandItem
                    value="__clear__"
                    onSelect={() => column.setFilterValue(undefined)}
                    className="justify-center text-center"
                  >
                    {t("dataTable.clearFilter")}
                  </CommandItem>
                </CommandGroup>
              </>
            ) : null}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
