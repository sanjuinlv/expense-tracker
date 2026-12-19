import Link from "next/link";
import { formatINR, formatShortDay } from "@/lib/format";

export type LargestRow = {
  id: string;
  date: string;
  title: string;
  category: string;
  method: string;
  amount: number;
};

export function LargestExpenses({ rows, month, monthName }: { rows: LargestRow[]; month: string; monthName: string }) {
  return (
    <section aria-labelledby="big-h" className="card flex min-w-0 flex-[3_1_480px] flex-col gap-2 p-5">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="big-h" className="text-[17px] font-semibold">
          Largest expenses
        </h2>
        <Link href={`/?month=${month}`} className="text-sm font-medium text-indigo-600 hover:text-indigo-700">
          All of {monthName}
        </Link>
      </div>

      {rows.length === 0 ? (
        <p className="py-6 text-center text-sm text-slate-500">No expenses this month.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[460px] text-left text-sm">
            <thead className="text-xs text-slate-500">
              <tr className="border-b border-slate-100">
                <th scope="col" className="w-[17%] px-2 py-3 font-medium">Date</th>
                <th scope="col" className="w-[31%] px-2 py-3 font-medium">Note</th>
                <th scope="col" className="w-[24%] px-2 py-3 font-medium">Category</th>
                <th scope="col" className="w-[12%] px-2 py-3 font-medium">Paid by</th>
                <th scope="col" className="w-[16%] px-2 py-3 text-right font-medium">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((e) => (
                <tr key={e.id} className="hover:bg-slate-50">
                  <td className="whitespace-nowrap px-2 py-3 text-slate-500">{formatShortDay(e.date)}</td>
                  <th scope="row" className="max-w-0 truncate px-2 py-3 font-medium">
                    <Link href={`/expenses/${e.id}`} className="hover:underline">
                      {e.title}
                    </Link>
                  </th>
                  <td className="truncate px-2 py-3">{e.category}</td>
                  <td className="px-2 py-3 text-slate-600">{e.method}</td>
                  <td className="whitespace-nowrap px-2 py-3 text-right font-semibold">{formatINR(e.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
