import Link from "next/link";
import { formatINR } from "@/lib/format";
import { Change } from "./Change";

export type CategoryRow = {
  id: string | null;
  icon: string;
  name: string;
  color: string;
  total: number;
  prev: number | null;
  share: number;
};

export function CategoryBreakdown({
  rows,
  month,
  compareLabel,
}: {
  rows: CategoryRow[];
  month: string;
  /** e.g. "vs 1–19 Nov"; empty when there is nothing to compare with. */
  compareLabel: string;
}) {
  return (
    <section aria-labelledby="cat-h" className="card flex min-w-0 flex-[2_1_340px] flex-col gap-3.5 p-5">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="cat-h" className="text-[17px] font-semibold">
          By category
        </h2>
        {compareLabel && rows.length > 0 && <span className="text-[13px] text-slate-500">{compareLabel}</span>}
      </div>

      {rows.length === 0 ? (
        <p className="py-6 text-center text-sm text-slate-500">No spending this month.</p>
      ) : (
        <>
          <div aria-hidden="true" className="flex h-3 gap-0.5 overflow-hidden rounded-md">
            {rows.map((c) => (
              <span key={c.id ?? "none"} style={{ width: `${c.share * 100}%`, backgroundColor: c.color }} />
            ))}
          </div>
          <ul className="flex flex-col gap-0.5">
            {rows.map((c) => (
              <li key={c.id ?? "none"}>
                <Link
                  href={`/?${new URLSearchParams({ month, category: c.id ?? "none" })}`}
                  aria-label={`${c.name}: ${formatINR(c.total)}, ${Math.round(c.share * 100)}% of the month. Show these expenses`}
                  className="flex min-h-11 items-center gap-2.5 rounded-lg px-1.5 py-1 text-sm hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                >
                  <span
                    className="flex h-8 w-8 flex-none items-center justify-center rounded-full text-base"
                    style={{ backgroundColor: `${c.color}22` }}
                  >
                    {c.icon}
                  </span>
                  <span className="min-w-0 flex-1 truncate font-medium">
                    {c.name} <span className="font-normal text-slate-500">{Math.round(c.share * 100)}%</span>
                  </span>
                  <span className="font-semibold">{formatINR(c.total)}</span>
                  {c.prev !== null && <Change cur={c.total} prev={c.prev} className="w-14 text-right text-xs font-semibold" />}
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
