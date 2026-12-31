"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { PAYMENT_METHODS, parseAmountToPaise, type PaymentMethod } from "@/lib/format";

export type ExpenseFormState = { error?: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function saveExpense(
  _prev: ExpenseFormState,
  formData: FormData,
): Promise<ExpenseFormState> {
  const { supabase } = await requireUser();

  const id = String(formData.get("id") ?? "");
  const amountPaise = parseAmountToPaise(String(formData.get("amount") ?? ""));
  const date = String(formData.get("date") ?? "");
  const categoryId = String(formData.get("category_id") ?? "");
  // Absent when the form had no people to show; then person_id is left as it is.
  const personId = formData.has("person_id") ? String(formData.get("person_id")) : undefined;
  const paymentMethod = String(formData.get("payment_method") ?? "") as PaymentMethod;
  const note = String(formData.get("note") ?? "").trim();

  if (amountPaise === null) return { error: "Enter a valid amount, e.g. 450 or 1250.50." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { error: "Pick a valid date." };
  if (categoryId && !UUID.test(categoryId)) return { error: "Pick a valid category." };
  if (personId && !UUID.test(personId)) return { error: "Pick a valid person." };
  if (!PAYMENT_METHODS.includes(paymentMethod)) return { error: "Pick a payment method." };
  if (note.length > 200) return { error: "Note must be 200 characters or fewer." };

  const row = {
    amount_paise: amountPaise,
    date,
    category_id: categoryId || null,
    ...(personId !== undefined && { person_id: personId || null }),
    payment_method: paymentMethod,
    note,
  };

  // Row Level Security ensures users can only insert/update their own rows.
  const { error } = id
    ? await supabase.from("expenses").update(row).eq("id", id)
    : await supabase.from("expenses").insert(row);
  if (error) return { error: `Could not save expense: ${error.message}` };

  redirect(`/?month=${date.slice(0, 7)}`);
}

export async function deleteExpense(formData: FormData) {
  const { supabase } = await requireUser();
  const id = String(formData.get("id") ?? "");
  const month = String(formData.get("month") ?? "");

  if (UUID.test(id)) {
    await supabase.from("expenses").delete().eq("id", id);
  }
  redirect(/^\d{4}-\d{2}$/.test(month) ? `/?month=${month}` : "/");
}
