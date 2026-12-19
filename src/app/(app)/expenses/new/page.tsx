import Link from "next/link";
import { Suspense } from "react";
import { ExpenseForm } from "@/components/ExpenseForm";
import { requireUser } from "@/lib/auth";
import { todayIST, type Category } from "@/lib/format";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default function NewExpensePage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/" className="text-slate-500 hover:text-slate-900">
          ← Back
        </Link>
        <h1 className="text-xl font-semibold">Add expense</h1>
      </div>
      <Suspense fallback={<p className="text-slate-400">Loading…</p>}>
        <NewExpenseForm searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function NewExpenseForm({ searchParams }: { searchParams: SearchParams }) {
  const { date } = await searchParams;
  const { supabase } = await requireUser();
  const { data: categories } = await supabase
    .from("categories")
    .select("id, name, icon, color")
    .order("name")
    .returns<Category[]>();

  return (
    <ExpenseForm
      categories={categories ?? []}
      defaultDate={typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : todayIST()}
    />
  );
}
