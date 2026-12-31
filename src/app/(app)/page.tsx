import Link from "next/link";
import { Suspense } from "react";
import { Change } from "@/components/insights/Change";
import { requireUser } from "@/lib/auth";
import {
  daysInMonth,
  formatDayHeading,
  formatINR,
  formatMonth,
  formatMonthName,
  formatMonthShort,
  monthRange,
  shiftMonth,
  todayIST,
  type Category,
  type Expense,
  type Person,
} from "@/lib/format";
import { dayOf, sumPaise, upToDay } from "@/lib/insights";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default function HomePage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <Suspense fallback={<p className="py-12 text-center text-slate-400">Loading…</p>}>
        <ExpenseList searchParams={searchParams} />
      </Suspense>
      <Link
        href="/expenses/new"
        aria-label="Add expense"
        className="fixed bottom-6 right-6 flex sm:hidden h-14 w-14 items-center justify-center rounded-full bg-indigo-600 text-3xl text-white shadow-lg hover:bg-indigo-700"
      >
        +
      </Link>
    </>
  );
}

function param(value: string | string[] | undefined) {
  return typeof value === "string" ? value : "";
}

async function ExpenseList({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const { supabase } = await requireUser();

  const today = todayIST();
  const month = /^\d{4}-\d{2}$/.test(param(params.month)) ? param(params.month) : today.slice(0, 7);
  const categoryFilter = param(params.category);
  const personFilter = param(params.person);
  const search = param(params.q).trim();
  const { from, to } = monthRange(month);

  let query = supabase
    .from("expenses")
    .select("id, amount_paise, date, category_id, person_id, payment_method, note")
    .gte("date", from)
    .lte("date", to)
    .order("date", { ascending: false })
    .order("created_at", { ascending: false });
  if (categoryFilter === "none") query = query.is("category_id", null);
  else if (categoryFilter) query = query.eq("category_id", categoryFilter);
  if (personFilter === "none") query = query.is("person_id", null);
  else if (personFilter) query = query.eq("person_id", personFilter);
  if (search) query = query.ilike("note", `%${search}%`);

  const filtered = Boolean(categoryFilter || personFilter || search);
  const prevMonth = shiftMonth(month, -1);
  const prevRange = monthRange(prevMonth);

  const [{ data: categories }, { data: people }, { data: expenses, error }, { data: prevRows }] = await Promise.all([
    supabase.from("categories").select("id, name, icon, color").order("name"),
    supabase.from("people").select("id, name").order("sort_order").order("created_at").returns<Person[]>(),
    query.returns<Expense[]>(),
    // Previous month, for the "vs last month" line (unfiltered view only).
    filtered
      ? Promise.resolve({ data: null })
      : supabase
          .from("expenses")
          .select("amount_paise, date")
          .gte("date", prevRange.from)
          .lte("date", prevRange.to)
          .returns<Pick<Expense, "amount_paise" | "date">[]>(),
  ]);

  const categoryById = new Map((categories ?? []).map((c: Pick<Category, "id" | "name" | "icon" | "color">) => [c.id, c]));
  const personName = new Map((people ?? []).map((p) => [p.id, p.name]));
  const total = (expenses ?? []).reduce((sum, e) => sum + e.amount_paise, 0);

  // Same-period comparison: in the current month, days 1..today against the same days last month.
  let comparison: { prev: number; label: string } | null = null;
  if (prevRows && prevRows.length > 0 && month <= today.slice(0, 7)) {
    const isCurrent = month === today.slice(0, 7);
    const day = isCurrent ? Math.min(dayOf(today), daysInMonth(prevMonth)) : daysInMonth(prevMonth);
    comparison = {
      prev: sumPaise(upToDay(prevRows, day)),
      label: isCurrent ? `1–${day} ${formatMonthShort(prevMonth)}` : formatMonthName(prevMonth),
    };
  }

  // Group by date; rows are already sorted newest first.
  const days = new Map<string, Expense[]>();
  for (const e of expenses ?? []) {
    days.set(e.date, [...(days.get(e.date) ?? []), e]);
  }

  const monthHref = (m: string) => {
    const qs = new URLSearchParams({ month: m });
    if (categoryFilter) qs.set("category", categoryFilter);
    if (personFilter) qs.set("person", personFilter);
    if (search) qs.set("q", search);
    return `/?${qs}`;
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <Link href={monthHref(shiftMonth(month, -1))} className="btn-secondary px-3" aria-label="Previous month">
          ‹
        </Link>
        <h1 className="text-lg font-semibold">{formatMonth(month)}</h1>
        <Link href={monthHref(shiftMonth(month, 1))} className="btn-secondary px-3" aria-label="Next month">
          ›
        </Link>
      </div>

      <section className="card p-5">
        <p className="text-sm text-slate-500">
          {filtered ? "Total (filtered)" : "Spent this month"}
        </p>
        <p className="mt-1 text-3xl font-semibold">{formatINR(total)}</p>
        <p className="mt-1 text-sm text-slate-500">
          {expenses?.length ?? 0} expense{expenses?.length === 1 ? "" : "s"}
        </p>
        {comparison && (
          <p className="mt-1 text-sm text-slate-500">
            <Change cur={total} prev={comparison.prev} className="font-medium" /> vs {comparison.label} ·{" "}
            <Link href={`/insights?month=${month}`} className="font-medium text-indigo-600 hover:text-indigo-700">
              Insights →
            </Link>
          </p>
        )}
      </section>

      {/* Phone: the two filters on one line, search and Go below. Wider: all on one line. */}
      <form className="flex flex-wrap gap-2" action="/">
        <input type="hidden" name="month" value={month} />
        <select
          name="category"
          aria-label="Category"
          defaultValue={categoryFilter}
          className="input min-w-0 grow basis-[40%] sm:w-46 sm:flex-none"
        >
          <option value="">All categories</option>
          {(categories ?? []).map((c) => (
            <option key={c.id} value={c.id}>
              {c.icon} {c.name}
            </option>
          ))}
          <option value="none">Uncategorized</option>
        </select>
        <select
          name="person"
          aria-label="Spent for"
          defaultValue={personFilter}
          className="input min-w-0 grow basis-[40%] sm:w-40 sm:flex-none"
        >
          <option value="">Everyone</option>
          {(people ?? []).map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
          <option value="none">Unassigned</option>
        </select>
        <input
          name="q"
          type="search"
          placeholder="Search notes"
          defaultValue={search}
          className="input min-w-0 grow basis-[60%] sm:basis-0"
        />
        <button type="submit" className="btn-secondary">
          Go
        </button>
      </form>

      {error && <p className="text-sm text-red-600">Could not load expenses: {error.message}</p>}

      {days.size === 0 && !error ? (
        <div className="card p-10 text-center text-slate-500">
          <p className="text-4xl">🧾</p>
          <p className="mt-2">{filtered ? "No expenses match your filters." : "No expenses this month yet."}</p>
          {!filtered && (
            <Link href="/expenses/new" className="btn-primary mt-4">
              Add your first expense
            </Link>
          )}
        </div>
      ) : (
        [...days].map(([date, items]) => (
          <section key={date} id={`day-${date}`} className="scroll-mt-20">
            <div className="mb-2 flex justify-between px-1 text-sm text-slate-500">
              <h2 className="font-medium">{formatDayHeading(date, today)}</h2>
              <span>{formatINR(items.reduce((s, e) => s + e.amount_paise, 0))}</span>
            </div>
            <ul className="card divide-y divide-slate-100">
              {items.map((e) => {
                const c = e.category_id ? categoryById.get(e.category_id) : undefined;
                return (
                  <li key={e.id}>
                    <Link href={`/expenses/${e.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50">
                      <span
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xl"
                        style={{ backgroundColor: `${c?.color ?? "#94a3b8"}22` }}
                      >
                        {c?.icon ?? "❔"}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{e.note || c?.name || "Uncategorized"}</span>
                        <span className="block truncate text-sm text-slate-500">
                          {c?.name ?? "Uncategorized"} ·{" "}
                          {(e.person_id && personName.get(e.person_id)) || "Unassigned"} · {e.payment_method}
                        </span>
                      </span>
                      <span className="font-semibold">{formatINR(e.amount_paise)}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
