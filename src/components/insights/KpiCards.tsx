import { formatINR, formatINRCompact } from "@/lib/format";
import { Change } from "./Change";

export type KpiData = {
  isCurrent: boolean;
  isFuture: boolean;
  monthName: string;
  prevMonthName: string;
  total: number;
  count: number;
  projected: number | null;
  /** Previous month total for the same period, or null when there is no earlier data. */
  prevTotal: number | null;
  /** e.g. "by 19 Nov" or "in November". */
  prevPeriod: string;
  avgNonFixed: number;
  elapsed: number;
  fixedNames: string[];
  top: { icon: string; name: string; total: number; share: number } | null;
};

function Card({ label, value, sub }: { label: string; value: React.ReactNode; sub: React.ReactNode }) {
  return (
    <div className="card flex min-w-0 flex-col gap-1 px-5 py-4">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="truncate text-3xl font-semibold">{value}</p>
      <p className="truncate text-[13px] text-slate-500">{sub}</p>
    </div>
  );
}

export function KpiCards({ data: d }: { data: KpiData }) {
  const excluding = d.fixedNames.length ? `Excluding ${d.fixedNames.join(", ")} · ` : "";
  const days = `${d.elapsed} day${d.elapsed === 1 ? "" : "s"}`;

  return (
    <section aria-label="Summary" className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-3">
      <Card
        label={d.isCurrent ? "Spent this month" : `Spent in ${d.monthName}`}
        value={formatINR(d.total)}
        sub={
          <>
            {d.count} expense{d.count === 1 ? "" : "s"}
            {d.projected !== null && ` · on pace for ~${formatINRCompact(d.projected)}`}
          </>
        }
      />
      <Card
        label={`vs ${d.prevMonthName}`}
        value={d.prevTotal === null ? <span className="text-slate-400">—</span> : <Change cur={d.total} prev={d.prevTotal} />}
        sub={d.prevTotal === null ? "No earlier data" : `${formatINR(d.prevTotal)} ${d.prevPeriod}`}
      />
      <Card
        label="Daily average"
        value={d.isFuture ? <span className="text-slate-400">—</span> : formatINR(Math.round(d.avgNonFixed / 100) * 100)}
        sub={d.isFuture ? "Month hasn't started" : `${excluding}${days}`}
      />
      <Card
        label="Top category"
        value={d.top ? `${d.top.icon} ${d.top.name}` : <span className="text-slate-400">—</span>}
        sub={
          d.top
            ? `${formatINR(d.top.total)} · ${Math.round(d.top.share * 100)}% of spending${
                d.fixedNames.length ? ` outside ${d.fixedNames.join(", ")}` : ""
              }`
            : "No spending yet"
        }
      />
    </section>
  );
}
