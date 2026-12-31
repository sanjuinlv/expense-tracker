"use client";

import { useActionState } from "react";
import type { Person } from "@/lib/format";
import { savePerson, type PersonFormState } from "./actions";

/** Inline form used both for adding a new person and renaming an existing one. */
export function PersonForm({ person }: { person?: Person }) {
  const [state, formAction, pending] = useActionState<PersonFormState, FormData>(savePerson, {});

  return (
    <form action={formAction} className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
      {person && <input type="hidden" name="id" value={person.id} />}
      <input
        name="name"
        required
        maxLength={24}
        defaultValue={person?.name ?? ""}
        placeholder="New person name"
        aria-label="Person name"
        className="input w-auto min-w-0 flex-1"
      />
      <button type="submit" disabled={pending} className={person ? "btn-secondary" : "btn-primary"}>
        {pending ? "…" : person ? "Save" : "Add"}
      </button>
      {state.error && (
        <p role="alert" className="w-full text-sm text-red-600">
          {state.error}
        </p>
      )}
    </form>
  );
}
