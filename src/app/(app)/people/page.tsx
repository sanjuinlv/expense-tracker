import { Suspense } from "react";
import { ConfirmSubmit } from "@/components/ConfirmSubmit";
import { ManageTabs } from "@/components/ManageTabs";
import { requireUser } from "@/lib/auth";
import type { Person } from "@/lib/format";
import { deletePerson } from "./actions";
import { PersonForm } from "./PersonForm";

export default function PeoplePage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-semibold">People</h1>
        <ManageTabs current="/people" />
      </div>

      <section className="card p-4">
        <h2 className="mb-3 text-sm font-medium text-slate-600">Add a person</h2>
        <PersonForm />
      </section>

      <p className="text-sm text-slate-500">
        People you can pick under <strong className="font-medium">Spent for</strong>. Renaming someone updates all their
        past expenses. The first person is the default for new expenses, so they can be renamed but not deleted.
      </p>

      <Suspense fallback={<p className="text-slate-400">Loading…</p>}>
        <PeopleList />
      </Suspense>
    </div>
  );
}

async function PeopleList() {
  const { supabase } = await requireUser();
  const { data: people, error } = await supabase
    .from("people")
    .select("id, name")
    .order("sort_order")
    .order("created_at")
    .returns<Person[]>();

  if (error) return <p className="text-sm text-red-600">Could not load people: {error.message}</p>;

  return (
    <ul className="card divide-y divide-slate-100">
      {(people ?? []).map((p, i) => (
        <li key={p.id} className="flex items-start gap-2 p-3">
          <PersonForm person={p} />
          {i === 0 ? (
            <span className="w-20 py-2.5 text-center text-sm text-slate-500">Default</span>
          ) : (
            <form action={deletePerson}>
              <input type="hidden" name="id" value={p.id} />
              <ConfirmSubmit
                message={`Delete "${p.name}"? Their expenses will become Unassigned.`}
                className="btn-danger w-20 px-0"
              >
                Delete
              </ConfirmSubmit>
            </form>
          )}
        </li>
      ))}
    </ul>
  );
}
