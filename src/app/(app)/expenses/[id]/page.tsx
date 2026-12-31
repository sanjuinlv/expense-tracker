import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ConfirmSubmit } from "@/components/ConfirmSubmit";
import { ExpenseForm } from "@/components/ExpenseForm";
import { requireUser } from "@/lib/auth";
import { todayIST, type Category, type Expense, type Person } from "@/lib/format";
import { deleteExpense } from "../actions";

export default function EditExpensePage({ params }: PageProps<"/expenses/[id]">) {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/" className="text-slate-500 hover:text-slate-900">
          ← Back
        </Link>
        <h1 className="text-xl font-semibold">Edit expense</h1>
      </div>
      <Suspense fallback={<p className="text-slate-400">Loading…</p>}>
        <EditExpense params={params} />
      </Suspense>
    </div>
  );
}

async function EditExpense({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireUser();

  const [{ data: expense }, { data: categories }, { data: people }] = await Promise.all([
    supabase
      .from("expenses")
      .select("id, amount_paise, date, category_id, person_id, payment_method, note")
      .eq("id", id)
      .maybeSingle<Expense>(),
    supabase.from("categories").select("id, name, icon, color").order("name").returns<Category[]>(),
    supabase.from("people").select("id, name").order("sort_order").order("created_at").returns<Person[]>(),
  ]);
  if (!expense) notFound();

  return (
    <>
      <ExpenseForm categories={categories ?? []} people={people ?? []} expense={expense} defaultDate={todayIST()} />
      <form action={deleteExpense} className="border-t border-slate-200 pt-6">
        <input type="hidden" name="id" value={expense.id} />
        <input type="hidden" name="month" value={expense.date.slice(0, 7)} />
        <ConfirmSubmit message="Delete this expense?" className="btn-danger w-full">
          Delete expense
        </ConfirmSubmit>
      </form>
    </>
  );
}
