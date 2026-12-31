import { Suspense } from "react";
import { ConfirmSubmit } from "@/components/ConfirmSubmit";
import { ManageTabs } from "@/components/ManageTabs";
import { requireUser } from "@/lib/auth";
import type { Category } from "@/lib/format";
import { deleteCategory } from "./actions";
import { CategoryForm } from "./CategoryForm";

export default function CategoriesPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-semibold">Categories</h1>
        <ManageTabs current="/categories" />
      </div>

      <section className="card p-4">
        <h2 className="mb-3 text-sm font-medium text-slate-600">Add a category</h2>
        <CategoryForm />
      </section>

      <p className="text-sm text-slate-500">
        Tick <strong className="font-medium">Fixed monthly cost</strong> for regular bills like Rent: Insights leaves
        them out of the daily average, top category and calendar, and counts them once in the month&apos;s projection.
      </p>

      <Suspense fallback={<p className="text-slate-400">Loading…</p>}>
        <CategoryList />
      </Suspense>
    </div>
  );
}

async function CategoryList() {
  const { supabase } = await requireUser();
  const { data: categories, error } = await supabase
    .from("categories")
    .select("id, name, icon, color, is_fixed")
    .order("name")
    .returns<Category[]>();

  if (error) return <p className="text-sm text-red-600">Could not load categories: {error.message}</p>;

  return (
    <ul className="card divide-y divide-slate-100">
      {(categories ?? []).map((c) => (
        <li key={c.id} className="flex flex-wrap items-center gap-2 p-3">
          <CategoryForm category={c} />
          <form action={deleteCategory}>
            <input type="hidden" name="id" value={c.id} />
            <ConfirmSubmit
              message={`Delete "${c.name}"? Its expenses will become Uncategorized.`}
              className="btn-danger px-3"
            >
              Delete
            </ConfirmSubmit>
          </form>
        </li>
      ))}
    </ul>
  );
}
