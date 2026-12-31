"use client";

import { useActionState } from "react";
import { saveExpense, type ExpenseFormState } from "@/app/(app)/expenses/actions";
import { PAYMENT_METHODS, type Category, type Expense, type Person } from "@/lib/format";

type Props = {
  categories: Category[];
  /** In display order; the first person is the default for new expenses. */
  people: Person[];
  expense?: Expense;
  defaultDate: string;
};

export function ExpenseForm({ categories, people, expense, defaultDate }: Props) {
  const [state, formAction, pending] = useActionState<ExpenseFormState, FormData>(
    saveExpense,
    {},
  );

  return (
    <form action={formAction} className="space-y-5">
      {expense && <input type="hidden" name="id" value={expense.id} />}

      <label className="block">
        <span className="text-sm font-medium text-slate-600">Amount</span>
        <div className="relative mt-1">
          <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-2xl text-slate-400">
            ₹
          </span>
          <input
            name="amount"
            type="text"
            inputMode="decimal"
            required
            autoFocus={!expense}
            placeholder="0"
            defaultValue={expense ? String(expense.amount_paise / 100) : ""}
            className="input py-3 pl-9 text-3xl font-semibold"
          />
        </div>
      </label>

      <fieldset>
        <legend className="text-sm font-medium text-slate-600">Category</legend>
        <div className="mt-2 grid grid-cols-4 gap-2">
          {categories.map((c, i) => (
            <label key={c.id} className="cursor-pointer">
              <input
                type="radio"
                name="category_id"
                value={c.id}
                defaultChecked={expense ? expense.category_id === c.id : i === 0}
                className="peer sr-only"
              />
              <span className="flex flex-col items-center gap-1 rounded-lg border border-slate-200 bg-white px-1 py-2 text-xs text-slate-600 peer-checked:border-indigo-500 peer-checked:bg-indigo-50 peer-checked:text-indigo-700 peer-focus-visible:ring-2 peer-focus-visible:ring-indigo-300">
                <span className="text-xl">{c.icon}</span>
                <span className="w-full truncate text-center">{c.name}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {people.length > 0 && (
        <fieldset>
          <legend className="text-sm font-medium text-slate-600">Spent for</legend>
          <div className="mt-2 grid grid-cols-4 gap-2">
            {/* Only for expenses that are already unassigned, so that editing one doesn't assign it. */}
            {expense && expense.person_id === null && (
              <TextTile name="person_id" value="" label="Unassigned" defaultChecked />
            )}
            {people.map((p, i) => (
              <TextTile
                key={p.id}
                name="person_id"
                value={p.id}
                label={p.name}
                defaultChecked={expense ? expense.person_id === p.id : i === 0}
              />
            ))}
          </div>
        </fieldset>
      )}

      <fieldset>
        <legend className="text-sm font-medium text-slate-600">Paid by</legend>
        <div className="mt-2 grid grid-cols-4 gap-2">
          {PAYMENT_METHODS.map((m) => (
            <TextTile
              key={m}
              name="payment_method"
              value={m}
              label={m}
              defaultChecked={(expense?.payment_method ?? "UPI") === m}
            />
          ))}
        </div>
      </fieldset>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-[10rem_1fr]">
        <label className="block">
          <span className="text-sm font-medium text-slate-600">Date</span>
          <input
            name="date"
            type="date"
            required
            defaultValue={expense?.date ?? defaultDate}
            className="input mt-1"
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium text-slate-600">Note (optional)</span>
          <input
            name="note"
            type="text"
            maxLength={200}
            placeholder="e.g. Lunch with team"
            defaultValue={expense?.note ?? ""}
            className="input mt-1"
          />
        </label>
      </div>

      {state.error && <p className="text-sm text-red-600">{state.error}</p>}

      <button type="submit" disabled={pending} className="btn-primary w-full py-3 text-lg">
        {pending ? "Saving…" : expense ? "Save changes" : "Add expense"}
      </button>
    </form>
  );
}

/** A text-only radio option, styled as a tile. */
function TextTile({
  name,
  value,
  label,
  defaultChecked,
}: {
  name: string;
  value: string;
  label: string;
  defaultChecked?: boolean;
}) {
  return (
    <label className="min-w-0 cursor-pointer" title={label}>
      <input type="radio" name={name} value={value} defaultChecked={defaultChecked} className="peer sr-only" />
      <span className="block truncate rounded-lg border border-slate-200 bg-white py-2 text-center text-sm text-slate-600 peer-checked:border-indigo-500 peer-checked:bg-indigo-50 peer-checked:text-indigo-700 peer-focus-visible:ring-2 peer-focus-visible:ring-indigo-300">
        {label}
      </span>
    </label>
  );
}
