"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { formatINR, formatLongDay } from "@/lib/format";

export type CalendarDay = {
  day: number;
  total: number;
  count: number;
  /** Spend outside fixed categories; this drives the colour. */
  nonFixed: number;
  level: 0 | 1 | 2 | 3 | 4;
  /** Icon of a fixed-cost category paid on this day (e.g. 🏠), if any. */
  fixedIcon: string | null;
  future: boolean;
};

export type DayExpense = {
  id: string;
  day: number;
  amount: number;
  title: string;
  categoryName: string;
  icon: string;
  color: string;
  method: string;
  fixed: boolean;
};

const LEVEL_BG = ["#F1F5F9", "#C7D2FE", "#A5B4FC", "#4F46E5", "#312E81"];

export function DailyCalendar({
  month,
  monthName,
  monthShort,
  offset,
  days,
  expenses,
  avgNonFixed,
  today,
  fixedNames,
}: {
  month: string;
  monthName: string;
  monthShort: string;
  /** Blank cells before day 1 (Monday-first week). */
  offset: number;
  days: CalendarDay[];
  expenses: DayExpense[];
  avgNonFixed: number;
  /** Today's day number if this is the current month. */
  today: number | null;
  fixedNames: string[];
}) {
  const [selected, setSelected] = useState<number | null>(null);

  // Esc closes the day panel; only listen while it is open.
  useEffect(() => {
    if (selected === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelected(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected]);

  const fixedLabel = fixedNames.length ? fixedNames.join(", ") : "";
  const hasAny = days.some((d) => d.count > 0);

  return (
    <section aria-labelledby="cal-h" className="card flex min-w-0 flex-[2_1_380px] flex-col gap-3 p-5">
      <div>
        <h2 id="cal-h" className="text-[17px] font-semibold">
          Daily spending
        </h2>
        <p className="mt-0.5 text-[13px] text-slate-500">
          Tap a day to see its expenses{fixedLabel && ` · colour leaves out ${fixedLabel}`}
        </p>
      </div>

      <div aria-hidden="true" className="grid grid-cols-7 gap-[5px] text-center text-xs text-slate-500">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-[5px]">
        {Array.from({ length: offset }, (_, i) => (
          <span key={`blank-${i}`} className="h-10" />
        ))}
        {days.map((d) => {
          const isSel = selected === d.day;
          const dark = !d.future && d.level >= 3;
          const label = d.future
            ? `${d.day} ${monthName}, not yet`
            : `${d.day} ${monthName}${d.day === today ? " (today)" : ""}: ${formatINR(d.total)}, ${d.count} expense${
                d.count === 1 ? "" : "s"
              }`;
          return (
            <button
              key={d.day}
              type="button"
              aria-label={label}
              aria-pressed={d.future ? undefined : isSel}
              aria-controls={d.future ? undefined : "day-panel"}
              disabled={d.future}
              onClick={() => setSelected(isSel ? null : d.day)}
              className={`flex h-10 items-start justify-between rounded-md px-1.5 py-[3px] text-left text-[11px] font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 ${
                d.future
                  ? "cursor-default border border-dashed border-slate-300 bg-white text-slate-500"
                  : `cursor-pointer border border-transparent hover:brightness-95 ${dark ? "text-white" : "text-slate-700"}`
              } ${isSel ? "shadow-[0_0_0_2px_#fff,0_0_0_4px_#0F172A]" : ""} ${
                d.day === today && !isSel ? "ring-2 ring-inset ring-slate-900/30" : ""
              }`}
              style={d.future ? undefined : { backgroundColor: LEVEL_BG[d.level] }}
            >
              <span>{d.day}</span>
              {d.fixedIcon && (
                <span aria-hidden="true" className="text-[10px] opacity-85">
                  {d.fixedIcon}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
        <span>Less</span>
        {LEVEL_BG.map((bg) => (
          <span key={bg} className="h-3 w-4 rounded-[3px]" style={{ backgroundColor: bg }} />
        ))}
        <span>More</span>
        {hasAny && avgNonFixed > 0 && (
          <span className="ml-auto">Scale: your {formatINR(Math.round(avgNonFixed / 100) * 100)} daily average</span>
        )}
      </div>

      {selected !== null && (
        <DayPanel
          date={`${month}-${String(selected).padStart(2, "0")}`}
          dayLabel={`${selected} ${monthShort}`}
          month={month}
          items={expenses.filter((e) => e.day === selected).sort((a, b) => b.amount - a.amount)}
          avgNonFixed={avgNonFixed}
          onClose={() => setSelected(null)}
        />
      )}
    </section>
  );
}

function DayPanel({
  date,
  dayLabel,
  month,
  items,
  avgNonFixed,
  onClose,
}: {
  date: string;
  dayLabel: string;
  month: string;
  items: DayExpense[];
  avgNonFixed: number;
  onClose: () => void;
}) {
  const total = items.reduce((s, e) => s + e.amount, 0);
  const nonFixed = items.filter((e) => !e.fixed).reduce((s, e) => s + e.amount, 0);
  const fixedHere = [...new Set(items.filter((e) => e.fixed).map((e) => e.categoryName))];
  const avgText = formatINR(Math.round(avgNonFixed / 100) * 100);

  let cmp: string;
  let cmpColor = "text-slate-600";
  if (items.length === 0) {
    cmp = "Nothing spent on this day";
    cmpColor = "text-emerald-700";
  } else if (nonFixed === 0) {
    cmp = "Only fixed costs on this day";
  } else if (avgNonFixed <= 0) {
    cmp = "";
  } else {
    const ratio = nonFixed / avgNonFixed;
    if (ratio >= 1.2) {
      cmp = `${ratio.toFixed(1)}× your daily average of ${avgText}`;
      cmpColor = "text-amber-700";
    } else if (ratio <= 0.8) {
      cmp = `${Math.round((1 - ratio) * 100)}% below your daily average of ${avgText}`;
      cmpColor = "text-emerald-700";
    } else {
      cmp = `About your daily average of ${avgText}`;
    }
  }
  if (fixedHere.length && nonFixed > 0) cmp += ` · ${fixedHere.join(", ")} left out of this comparison`;

  // Category split for the bar.
  const split = new Map<string, { color: string; amount: number }>();
  for (const e of items) {
    const s = split.get(e.categoryName) ?? { color: e.color, amount: 0 };
    s.amount += e.amount;
    split.set(e.categoryName, s);
  }

  return (
    <div id="day-panel" role="region" aria-label={`Expenses on ${formatLongDay(date)}`} className="mt-1 flex flex-col gap-3 border-t border-slate-200 pt-4">
      <div className="flex items-start gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h3 className="text-base font-semibold">{formatLongDay(date)}</h3>
          <p className="text-sm text-slate-500">
            <strong className="text-[22px] font-semibold text-slate-900">{formatINR(total)}</strong> · {items.length} expense
            {items.length === 1 ? "" : "s"}
          </p>
          {cmp && <p className={`mt-1 text-[13px] font-medium ${cmpColor}`}>{cmp}</p>}
        </div>
        <button
          type="button"
          aria-label="Close day details"
          onClick={onClose}
          className="flex h-10 w-10 flex-none items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-600 hover:bg-slate-100"
        >
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>

      {items.length > 0 && (
        <>
          <div aria-hidden="true" className="flex h-2 gap-0.5 overflow-hidden rounded">
            {[...split.values()]
              .sort((a, b) => b.amount - a.amount)
              .map((s, i) => (
                <span key={i} style={{ width: `${(s.amount / total) * 100}%`, backgroundColor: s.color }} />
              ))}
          </div>
          <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200">
            {items.map((e) => (
              <li key={e.id}>
                <Link href={`/expenses/${e.id}`} className="flex items-center gap-3 px-3.5 py-2.5 hover:bg-slate-50">
                  <span
                    className="flex h-10 w-10 flex-none items-center justify-center rounded-full text-xl"
                    style={{ backgroundColor: `${e.color}22` }}
                  >
                    {e.icon}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{e.title}</span>
                    <span className="block text-[13px] text-slate-500">
                      {e.categoryName} · {e.method}
                    </span>
                  </span>
                  <span className="font-semibold">{formatINR(e.amount)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}

      <div className="flex flex-wrap gap-2.5">
        <Link href={`/?month=${month}#day-${date}`} className="btn-secondary h-11 flex-[1_1_160px] text-sm">
          Open in Expenses list
        </Link>
        <Link href={`/expenses/new?date=${date}`} className="btn-primary h-11 flex-[1_1_160px] text-sm">
          + Add expense on {dayLabel}
        </Link>
      </div>
    </div>
  );
}
