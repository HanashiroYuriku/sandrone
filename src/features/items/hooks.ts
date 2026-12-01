"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { itemKeys, itemsApi } from "@/features/items/api";
import type { Item, ItemFormValues } from "@/features/items/schemas";
import type { Id } from "@/types/api";
import { useTranslations } from "@/lib/i18n/react";

/*
 * Mutations: toasts come from `meta` (see lib/query-client.ts), cache updates from
 * `onSuccess`. Field-level validation errors are left to the form (`applyServerErrors`),
 * so the create/update hooks set no `errorMessage` toast.
 */

export function useCreateItem() {
  const queryClient = useQueryClient();
  const { t } = useTranslations();
  return useMutation({
    mutationFn: (values: ItemFormValues) => itemsApi.create(values),
    meta: { successMessage: t("items.toast.created") },
    onSuccess: async (item) => {
      queryClient.setQueryData(itemKeys.detail(item.id), item);
      await queryClient.invalidateQueries({ queryKey: itemKeys.lists() });
    },
  });
}

export function useUpdateItem() {
  const queryClient = useQueryClient();
  const { t } = useTranslations();
  return useMutation({
    mutationFn: ({ id, values }: { id: Id; values: ItemFormValues }) => itemsApi.update(id, values),
    meta: { successMessage: t("items.toast.saved") },
    onSuccess: async (item) => {
      queryClient.setQueryData(itemKeys.detail(item.id), item);
      await queryClient.invalidateQueries({ queryKey: itemKeys.lists() });
    },
  });
}

export function useDeleteItem() {
  const queryClient = useQueryClient();
  const { t } = useTranslations();
  return useMutation({
    mutationFn: (item: Pick<Item, "id" | "name">) => itemsApi.remove(item.id),
    meta: { successMessage: t("items.toast.deleted"), errorMessage: t("items.toast.deleteFailed") },
    onSuccess: async (_data, item) => {
      queryClient.removeQueries({ queryKey: itemKeys.detail(item.id) });
      await queryClient.invalidateQueries({ queryKey: itemKeys.lists() });
    },
  });
}

export function useDeleteItems() {
  const queryClient = useQueryClient();
  const { t } = useTranslations();
  return useMutation({
    mutationFn: (ids: Id[]) => itemsApi.removeMany(ids),
    meta: {
      successMessage: t("items.toast.deletedMany"),
      errorMessage: t("items.toast.deleteManyFailed"),
    },
    onSuccess: async (_data, ids) => {
      for (const id of ids) queryClient.removeQueries({ queryKey: itemKeys.detail(id) });
      await queryClient.invalidateQueries({ queryKey: itemKeys.lists() });
    },
  });
}
