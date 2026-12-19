"use server";

import { refresh } from "next/cache";
import { requireUser } from "@/lib/auth";

export type CategoryFormState = { error?: string; ok?: boolean };

function readCategory(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const icon = String(formData.get("icon") ?? "").trim() || "📦";
  const color = String(formData.get("color") ?? "#64748b");
  const is_fixed = formData.get("is_fixed") === "on";

  if (!name || name.length > 40) return { error: "Name must be 1–40 characters." };
  if ([...icon].length > 4) return { error: "Icon should be a single emoji." };
  if (!/^#[0-9a-f]{6}$/i.test(color)) return { error: "Pick a valid color." };
  return { values: { name, icon, color, is_fixed } };
}

function friendlyError(code: string | undefined, message: string) {
  return code === "23505" ? "A category with that name already exists." : message;
}

export async function saveCategory(
  _prev: CategoryFormState,
  formData: FormData,
): Promise<CategoryFormState> {
  const { supabase } = await requireUser();
  const parsed = readCategory(formData);
  if ("error" in parsed) return { error: parsed.error };

  const id = String(formData.get("id") ?? "");
  const { error } = id
    ? await supabase.from("categories").update(parsed.values).eq("id", id)
    : await supabase.from("categories").insert(parsed.values);
  if (error) return { error: friendlyError(error.code, error.message) };

  refresh();
  return { ok: true };
}

export async function deleteCategory(formData: FormData) {
  const { supabase } = await requireUser();
  const id = String(formData.get("id") ?? "");
  // Expenses in this category become "Uncategorized" (on delete set null).
  await supabase.from("categories").delete().eq("id", id);
  refresh();
}
