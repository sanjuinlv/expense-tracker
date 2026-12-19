"use client";

import { useActionState } from "react";
import type { Category } from "@/lib/format";
import { saveCategory, type CategoryFormState } from "./actions";

/** Inline form used both for adding a new category and editing an existing one. */
export function CategoryForm({ category }: { category?: Category }) {
  const [state, formAction, pending] = useActionState<CategoryFormState, FormData>(
    saveCategory,
    {},
  );

  return (
    <form
      action={formAction}
      className="flex flex-1 flex-wrap items-center gap-2"
    >
      {category && <input type="hidden" name="id" value={category.id} />}
      <input
        name="icon"
        defaultValue={category?.icon ?? ""}
        placeholder="🙂"
        aria-label="Icon (emoji)"
        className="input w-14 text-center text-xl"
      />
      <input
        name="name"
        required
        maxLength={40}
        defaultValue={category?.name ?? ""}
        placeholder="New category name"
        aria-label="Category name"
        className="input min-w-0 flex-1"
      />
      <input
        name="color"
        type="color"
        defaultValue={category?.color ?? "#64748b"}
        aria-label="Color"
        className="h-10 w-10 cursor-pointer rounded-lg border border-slate-300 bg-white p-1"
      />
      <label
        className="flex items-center gap-1.5 text-sm text-slate-600"
        title="Fixed costs (like Rent) are left out of daily averages on the Insights page"
      >
        <input
          name="is_fixed"
          type="checkbox"
          defaultChecked={category?.is_fixed ?? false}
          className="h-4 w-4 rounded border-slate-300 accent-indigo-600"
        />
        Fixed monthly cost
      </label>
      <button type="submit" disabled={pending} className={category ? "btn-secondary" : "btn-primary"}>
        {pending ? "…" : category ? "Save" : "Add"}
      </button>
      {state.error && <p className="w-full text-sm text-red-600">{state.error}</p>}
    </form>
  );
}
