import Link from "next/link";
import { formatINR } from "@/lib/format";

export type SpentForRow = {
  /** Null = Unassigned. */
  id: string | null;
  name: string;
  color: string;
  total: number;
  count: number;
  share: number;
};

export function SpentFor({ rows, month, monthName }: { rows: SpentForRow[]; month: string; monthName: string }) {
  const pct = (share: number) => `${Math.round(share * 100)}%`;
  return (
    <section aria-labelledby="for-h" className="card flex min-w-0 flex-col gap-3.5 p-5">
      <div>
        <h2 id="for-h" className="text-[17px] font-semibold">
          Spent for
        </h2>
        <p className="mt-0.5 text-[13px] text-slate-500">{monthName} · tap a person to see their expenses</p>
      </div>

      {rows.length === 0 ? (
        <p className="py-6 text-center text-sm text-slate-500">No spending this month.</p>
      ) : (
        <>
          <div aria-hidden="true" className="flex h-3 gap-0.5 overflow-hidden rounded-md">
            {rows.map((p) => (
              <span key={p.id ?? "none"} style={{ width: `${p.share * 100}%`, backgroundColor: p.color }} />
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-[repeat(auto-fit,minmax(150px,1fr))]">
            {rows.map((p) => (
              <Link
                key={p.id ?? "none"}
                href={`/?${new URLSearchParams({ month, person: p.id ?? "none" })}`}
                className="flex min-w-0 flex-col gap-0.5 rounded-lg border border-slate-200 p-3 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
              >
                <span className="flex items-center gap-1.5 text-[13px] text-slate-600">
                  <span className="h-2 w-2 flex-none rounded-full" style={{ backgroundColor: p.color }} />
                  <span className="truncate">{p.name}</span>
                </span>
                <span className="truncate text-lg font-semibold">{formatINR(p.total)}</span>
                <span className="text-xs text-slate-500">
                  {pct(p.share)} · {p.count} expense{p.count === 1 ? "" : "s"}
                </span>
              </Link>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
