import { formatINR, type PaymentMethod } from "@/lib/format";
import type { MethodTotal } from "@/lib/insights";

const METHOD_COLORS: Record<PaymentMethod, string> = {
  UPI: "#4F46E5",
  Bank: "#A5B4FC",
  Card: "#0F766E",
  Cash: "#64748B",
};

export function PaidBy({ methods, monthName }: { methods: MethodTotal[]; monthName: string }) {
  const pct = (share: number) => `${Math.round(share * 100)}%`;
  return (
    <section aria-labelledby="pay-h" className="card flex min-w-0 flex-[2_1_340px] flex-col gap-3.5 p-5">
      <div>
        <h2 id="pay-h" className="text-[17px] font-semibold">
          Paid by
        </h2>
        <p className="mt-0.5 text-[13px] text-slate-500">{monthName} · share of amount</p>
      </div>

      {methods.length === 0 ? (
        <p className="py-6 text-center text-sm text-slate-500">No spending this month.</p>
      ) : (
        <>
          <div
            role="img"
            aria-label={`Paid by: ${methods.map((m) => `${m.method} ${pct(m.share)}`).join(", ")}`}
            className="flex h-3 gap-0.5 overflow-hidden rounded-md"
          >
            {methods.map((m) => (
              <span key={m.method} style={{ width: `${m.share * 100}%`, backgroundColor: METHOD_COLORS[m.method] }} />
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {methods.map((m) => (
              <div key={m.method} className="flex min-w-0 flex-col gap-0.5 rounded-lg border border-slate-200 p-3">
                <span className="flex items-center gap-1.5 text-[13px] text-slate-600">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: METHOD_COLORS[m.method] }} />
                  {m.method}
                </span>
                <span className="truncate text-lg font-semibold">{formatINR(m.total)}</span>
                <span className="text-xs text-slate-500">
                  {pct(m.share)} · {m.count} expense{m.count === 1 ? "" : "s"}
                </span>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
