"use client";

import { useCallback } from "react";
import { parseAsString, useQueryState } from "nuqs";

const NEW = "new";

/**
 * Which item the create/edit sheet shows, kept in the URL (`?item=new`, `?item=item-0042`)
 * so an open form survives a reload, can be linked to, and closes with the back button.
 * A query param instead of an `/items/[id]` route keeps it working in static exports.
 */
export function useItemSheet() {
  const [value, setValue] = useQueryState("item", parseAsString.withOptions({ history: "push" }));

  const openNew = useCallback(() => void setValue(NEW), [setValue]);
  const openEdit = useCallback((id: string) => void setValue(id), [setValue]);
  const close = useCallback(() => void setValue(null), [setValue]);

  return {
    open: value !== null,
    /** `null` when closed or creating. */
    editId: value !== null && value !== NEW ? value : null,
    isNew: value === NEW,
    openNew,
    openEdit,
    close,
  };
}
