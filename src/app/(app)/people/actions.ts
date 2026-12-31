"use server";

import { refresh } from "next/cache";
import { requireUser } from "@/lib/auth";

export type PersonFormState = { error?: string; ok?: boolean };

export async function savePerson(_prev: PersonFormState, formData: FormData): Promise<PersonFormState> {
  const { supabase } = await requireUser();

  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  if (!name || name.length > 24) return { error: "Name must be 1–24 characters." };

  const { error } = id
    ? await supabase.from("people").update({ name }).eq("id", id)
    : await supabase.from("people").insert({ name });
  if (error) {
    // Names are unique per user, ignoring case.
    return { error: error.code === "23505" ? "A person with that name already exists." : error.message };
  }

  refresh();
  return { ok: true };
}

export async function deletePerson(formData: FormData) {
  const { supabase } = await requireUser();
  const id = String(formData.get("id") ?? "");

  // The first person is the default for new expenses, so they can't be deleted.
  const { data: first } = await supabase
    .from("people")
    .select("id")
    .order("sort_order")
    .order("created_at")
    .limit(1)
    .maybeSingle<{ id: string }>();

  if (first && first.id !== id) {
    // This person's expenses become "Unassigned" (on delete set null).
    await supabase.from("people").delete().eq("id", id);
  }
  refresh();
}
