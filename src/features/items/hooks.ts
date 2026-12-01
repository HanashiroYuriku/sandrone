"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { itemKeys, itemsApi } from "@/features/items/api";
import type { Item, ItemFormValues } from "@/features/items/schemas";
import type { Id } from "@/types/api";

/*
 * Mutations: toasts come from `meta` (see lib/query-client.ts), cache updates from
 * `onSuccess`. Field-level validation errors are left to the form (`applyServerErrors`),
 * so the create/update hooks set no `errorMessage` toast.
 */

export function useCreateItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (values: ItemFormValues) => itemsApi.create(values),
    meta: { successMessage: "Item created" },
    onSuccess: async (item) => {
      queryClient.setQueryData(itemKeys.detail(item.id), item);
      await queryClient.invalidateQueries({ queryKey: itemKeys.lists() });
    },
  });
}

export function useUpdateItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, values }: { id: Id; values: ItemFormValues }) => itemsApi.update(id, values),
    meta: { successMessage: "Changes saved" },
    onSuccess: async (item) => {
      queryClient.setQueryData(itemKeys.detail(item.id), item);
      await queryClient.invalidateQueries({ queryKey: itemKeys.lists() });
    },
  });
}

export function useDeleteItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (item: Pick<Item, "id" | "name">) => itemsApi.remove(item.id),
    meta: { successMessage: "Item deleted", errorMessage: "Couldn't delete the item" },
    onSuccess: async (_data, item) => {
      queryClient.removeQueries({ queryKey: itemKeys.detail(item.id) });
      await queryClient.invalidateQueries({ queryKey: itemKeys.lists() });
    },
  });
}

export function useDeleteItems() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (ids: Id[]) => itemsApi.removeMany(ids),
    meta: { successMessage: "Items deleted", errorMessage: "Couldn't delete the items" },
    onSuccess: async (_data, ids) => {
      for (const id of ids) queryClient.removeQueries({ queryKey: itemKeys.detail(id) });
      await queryClient.invalidateQueries({ queryKey: itemKeys.lists() });
    },
  });
}
