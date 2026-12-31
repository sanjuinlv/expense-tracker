import Link from "next/link";
import { Suspense } from "react";
import { CategoryBreakdown, type CategoryRow } from "@/components/insights/CategoryBreakdown";
import { DailyCalendar, type CalendarDay, type DayExpense } from "@/components/insights/DailyCalendar";
import { KpiCards } from "@/components/insights/KpiCards";
import { LargestExpenses } from "@/components/insights/LargestExpenses";
import { MonthlyTrend, type TrendBar } from "@/components/insights/MonthlyTrend";
import { PaidBy } from "@/components/insights/PaidBy";
import { SpendingPace } from "@/components/insights/SpendingPace";
import { SpentFor, type SpentForRow } from "@/components/insights/SpentFor";
import { requireUser } from "@/lib/auth";
import {
  daysInMonth,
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
import {
  byCategory,
  byPaymentMethod,
  byPerson,
  calendarLevel,
  cumulative,
  dailyTotals,
  dayOf,
  daysElapsed,
  fillMonths,
  isFixed,
  MIN_DAYS_FOR_PROJECTION,
  projectFromTotals,
  projection,
  sumPaise,
  trendWindow,
  upToDay,
} from "@/lib/insights";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

/** PostgREST's default max rows per request. */
const ROW_LIMIT = 1000;

const UNCATEGORIZED = { name: "Uncategorized", icon: "❔", color: "#94a3b8" };

/** Assigned to people in their display order, so a person keeps their colour from month to month. */
const PERSON_COLORS = ["#4F46E5", "#0F766E", "#F59E0B", "#DB2777", "#0EA5E9", "#7C2D12", "#A5B4FC", "#65A30D", "#9333EA", "#475569"];

export default function InsightsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    // data-wide tells the (app) layout to use the wider max-w-5xl container.
    <div data-wide className="flex flex-col gap-5">
      <Suspense fallback={<p className="py-12 text-center text-slate-400">Loading…</p>}>
        <Insights searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

function param(value: string | string[] | undefined) {
  return typeof value === "string" ? value : "";
}

async function Insights({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const { supabase } = await requireUser();

  const today = todayIST();
  const currentMonth = today.slice(0, 7);
  const month = /^\d{4}-\d{2}$/.test(param(params.month)) ? param(params.month) : currentMonth;
  const range = param(params.range) === "12" ? 12 : 6;
  const prevMonth = shiftMonth(month, -1);

  // Trend window, plus one month before it so the first bar has a "vs previous month".
  const win = trendWindow(month, currentMonth, range);
  const currentInWindow = currentMonth >= win.from && currentMonth <= win.to;

  const expensesIn = (m: string) => {
    const { from, to } = monthRange(m);
    return supabase
      .from("expenses")
      .select("id, amount_paise, date, category_id, person_id, payment_method, note", { count: "exact" })
      .gte("date", from)
      .lte("date", to)
      .order("date")
      .order("amount_paise", { ascending: false })
      .returns<Expense[]>();
  };

  const [categoriesRes, peopleRes, curRes, prevRes, totalsRes, fixedRes] = await Promise.all([
    supabase.from("categories").select("id, name, icon, color, is_fixed").order("name").returns<Category[]>(),
    supabase.from("people").select("id, name").order("sort_order").order("created_at").returns<Person[]>(),
    expensesIn(month),
    expensesIn(prevMonth),
    supabase.rpc("monthly_totals", {
      p_from: monthRange(shiftMonth(win.from, -1)).from,
      p_to: monthRange(win.to).to,
    }),
    currentInWindow
      ? supabase.rpc("monthly_fixed_totals", {
          p_from: monthRange(currentMonth).from,
          p_to: monthRange(currentMonth).to,
        })
      : Promise.resolve({ data: [], error: null }),
  ]);

  const error = categoriesRes.error ?? peopleRes.error ?? curRes.error ?? prevRes.error ?? totalsRes.error ?? fixedRes.error;
  if (error) {
    return (
      <div className="card p-6 text-sm text-red-600">
        <p>Could not load insights: {error.message}</p>
        <p className="mt-2 text-slate-600">
          If this is a new setup, run <code>supabase/phase2-insights.sql</code> and{" "}
          <code>supabase/add-people.sql</code> in the Supabase SQL editor (see the README).
        </p>
      </div>
    );
  }

  const categories = categoriesRes.data ?? [];
  const rows = curRes.data ?? [];
  const prevRowsAll = prevRes.data ?? [];
  const truncated =
    (curRes.count ?? 0) > rows.length || (prevRes.count ?? 0) > prevRowsAll.length || rows.length >= ROW_LIMIT;

  const categoryById = new Map(categories.map((c) => [c.id, c]));
  const catInfo = (id: string | null) => (id && categoryById.get(id)) || UNCATEGORIZED;
  const fixedCats = categories.filter((c) => c.is_fixed);
  const fixedIds = new Set(fixedCats.map((c) => c.id));
  const fixedNames = fixedCats.map((c) => c.name);

  // ---- Periods --------------------------------------------------------------
  const isCurrent = month === currentMonth;
  const isFuture = month > currentMonth;
  const dim = daysInMonth(month);
  const dimPrev = daysInMonth(prevMonth);
  const elapsed = daysElapsed(month, today);
  const hasPrev = prevRowsAll.length > 0;
  // Same-period rule: in the current month compare days 1..today with the same days last month.
  const prevCompareDay = isCurrent ? Math.min(dayOf(today), dimPrev) : dimPrev;
  const prevSame = hasPrev ? upToDay(prevRowsAll, prevCompareDay) : null;
  const prevShort = formatMonthShort(prevMonth);
  const prevPeriodLabel = isCurrent ? `1–${prevCompareDay} ${prevShort}` : formatMonthName(prevMonth);

  // ---- Totals ---------------------------------------------------------------
  const total = sumPaise(rows);
  const fixedSpent = sumPaise(rows.filter((r) => isFixed(r, fixedIds)));
  const nonFixed = total - fixedSpent;
  const avgNonFixed = elapsed > 0 ? nonFixed / elapsed : 0;
  const showProjection = isCurrent && elapsed >= MIN_DAYS_FOR_PROJECTION;
  const projected = showProjection ? projection(rows, fixedIds, elapsed, dim) : null;

  const catTotals = byCategory(rows, prevSame);
  const categoryRows: CategoryRow[] = catTotals.map((c) => {
    const { name, icon, color } = catInfo(c.categoryId);
    return { id: c.categoryId, name, icon, color, total: c.total, prev: c.prev, share: c.share };
  });
  const top = catTotals.find((c) => c.categoryId === null || !fixedIds.has(c.categoryId));

  const people = peopleRes.data ?? [];
  const spentForRows: SpentForRow[] = byPerson(rows).map(({ personId, ...t }) => {
    const i = people.findIndex((p) => p.id === personId);
    return i < 0
      ? { id: null, name: "Unassigned", color: "#94a3b8", ...t }
      : { id: personId, name: people[i].name, color: PERSON_COLORS[i % PERSON_COLORS.length], ...t };
  });

  // ---- Trend ----------------------------------------------------------------
  const filled = fillMonths(
    ((totalsRes.data ?? []) as { month: string; total_paise: number }[]),
    shiftMonth(win.from, -1),
    win.to,
  );
  const currentFixed = Number(((fixedRes.data ?? []) as { total_paise: number }[])[0]?.total_paise ?? 0);
  const bars: TrendBar[] = filled.slice(1).map((m, i) => {
    const inProgress = m.month === currentMonth;
    const curElapsed = dayOf(today);
    return {
      month: m.month,
      label: formatMonthShort(m.month),
      longLabel: formatMonth(m.month),
      total: m.total,
      prevTotal: filled[i].total,
      inProgress,
      projected:
        inProgress && curElapsed >= MIN_DAYS_FOR_PROJECTION
          ? projectFromTotals(m.total, currentFixed, curElapsed, daysInMonth(m.month))
          : null,
    };
  });
  // Average over complete months, starting from the first month with any spending.
  const firstWithData = bars.findIndex((b) => b.total > 0);
  const complete = firstWithData < 0 ? [] : bars.slice(firstWithData).filter((b) => b.month < currentMonth);
  const average = complete.length ? sumPaise(complete.map((b) => ({ amount_paise: b.total }))) / complete.length : null;
  const averageRange = complete.length
    ? complete.length === 1
      ? complete[0].label
      : `${complete[0].label}–${complete[complete.length - 1].label}`
    : "";

  // Nothing at all to show: no spending in the window or in the selected month.
  if (bars.every((b) => b.total === 0) && rows.length === 0) {
    return (
      <>
        <MonthHeader month={month} range={range} isCurrent={isCurrent} isFuture={isFuture} elapsed={elapsed} dim={dim} />
        <div className="card p-10 text-center text-slate-500">
          <p className="text-4xl">📊</p>
          <p className="mt-2">No spending to chart yet.</p>
          <Link href="/expenses/new" className="btn-primary mt-4">
            Add an expense
          </Link>
        </div>
      </>
    );
  }

  // ---- Pace -----------------------------------------------------------------
  const paceCur = cumulative(dailyTotals(rows, dim)).slice(0, elapsed);
  const pacePrev = hasPrev ? cumulative(dailyTotals(prevRowsAll, dimPrev)) : null;

  // ---- Calendar -------------------------------------------------------------
  const dayTotals = dailyTotals(rows, dim);
  const dayNonFixed = dailyTotals(rows, dim, { excludeFixed: fixedIds });
  const calendarDays: CalendarDay[] = dayTotals.map((t, i) => {
    const day = i + 1;
    const fixedRow = rows.find((r) => dayOf(r.date) === day && isFixed(r, fixedIds));
    return {
      day,
      total: t,
      count: rows.filter((r) => dayOf(r.date) === day).length,
      nonFixed: dayNonFixed[i],
      level: calendarLevel(dayNonFixed[i], avgNonFixed),
      fixedIcon: fixedRow ? catInfo(fixedRow.category_id).icon : null,
      future: day > elapsed,
    };
  });
  const [y, m] = month.split("-").map(Number);
  const offset = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7;
  const dayExpenses: DayExpense[] = rows.map((r) => {
    const c = catInfo(r.category_id);
    return {
      id: r.id,
      day: dayOf(r.date),
      amount: r.amount_paise,
      title: r.note || c.name,
      categoryName: c.name,
      icon: c.icon,
      color: c.color,
      method: r.payment_method,
      fixed: isFixed(r, fixedIds),
    };
  });

  // ---- Largest --------------------------------------------------------------
  const largest = [...rows]
    .sort((a, b) => b.amount_paise - a.amount_paise)
    .slice(0, 6)
    .map((r) => {
      const c = catInfo(r.category_id);
      return {
        id: r.id,
        date: r.date,
        title: r.note || c.name,
        category: `${c.icon} ${c.name}`,
        method: r.payment_method,
        amount: r.amount_paise,
      };
    });

  const monthName = formatMonthName(month);
  const monthShort = formatMonthShort(month);

  return (
    <>
      <MonthHeader month={month} range={range} isCurrent={isCurrent} isFuture={isFuture} elapsed={elapsed} dim={dim} />

      {truncated && (
        <p role="alert" className="rounded-lg bg-amber-50 px-4 py-2 text-sm text-amber-800">
          This month has more than {ROW_LIMIT} expenses, so some figures below may be incomplete.
        </p>
      )}

      <KpiCards
        data={{
          isCurrent,
          isFuture,
          monthName,
          prevMonthName: formatMonthName(prevMonth),
          total,
          count: rows.length,
          projected,
          prevTotal: prevSame ? sumPaise(prevSame) : null,
          prevPeriod: isCurrent ? `by ${prevCompareDay} ${prevShort}` : `in ${prevShort}`,
          avgNonFixed,
          elapsed,
          fixedNames,
          top: top
            ? {
                icon: catInfo(top.categoryId).icon,
                name: catInfo(top.categoryId).name,
                total: top.total,
                share: nonFixed > 0 ? top.total / nonFixed : 0,
              }
            : null,
        }}
      />

      <div className="flex flex-wrap items-start gap-4">
        <MonthlyTrend
          bars={bars}
          selected={month}
          range={range}
          average={average}
          averageRange={averageRange}
          fixedNames={fixedNames}
        />
        <CategoryBreakdown rows={categoryRows} month={month} compareLabel={hasPrev ? `vs ${prevPeriodLabel}` : ""} />
      </div>

      <div className="flex flex-wrap items-start gap-4">
        <SpendingPace
          key={month}
          cur={paceCur}
          prev={pacePrev}
          projected={projected}
          days={dim}
          monthShort={monthShort}
          prevShort={prevShort}
          monthLabel={`${monthShort} ${y}`}
          prevLabel={`${prevShort} ${prevMonth.slice(0, 4)}`}
        />
        <PaidBy methods={byPaymentMethod(rows)} monthName={monthName} />
      </div>

      <SpentFor rows={spentForRows} month={month} monthName={monthName} />

      <div className="flex flex-wrap items-start gap-4">
        <DailyCalendar
          key={month}
          month={month}
          monthName={monthName}
          monthShort={monthShort}
          offset={offset}
          days={calendarDays}
          expenses={dayExpenses}
          avgNonFixed={avgNonFixed}
          today={isCurrent ? dayOf(today) : null}
          fixedNames={fixedNames}
        />
        <LargestExpenses rows={largest} month={month} monthName={monthName} />
      </div>
    </>
  );
}

function MonthHeader({
  month,
  range,
  isCurrent,
  isFuture,
  elapsed,
  dim,
}: {
  month: string;
  range: number;
  isCurrent: boolean;
  isFuture: boolean;
  elapsed: number;
  dim: number;
}) {
  const href = (m: string, r: number) => `/insights?month=${m}&range=${r}`;
  const note = isCurrent
    ? `1–${elapsed} ${formatMonthShort(month)} · month in progress`
    : isFuture
      ? "Not started yet"
      : `Full month · ${dim} days`;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <Link href={href(shiftMonth(month, -1), range)} className="btn-secondary h-11 w-11 px-0 text-lg" aria-label="Previous month">
          ‹
        </Link>
        <div className="min-w-[170px] text-center">
          <h1 className="text-[22px] font-semibold">{formatMonth(month)}</h1>
          <p className="text-xs text-slate-500">{note}</p>
        </div>
        <Link href={href(shiftMonth(month, 1), range)} className="btn-secondary h-11 w-11 px-0 text-lg" aria-label="Next month">
          ›
        </Link>
      </div>
      <nav aria-label="Trend range" className="flex gap-0.5 rounded-[10px] border border-slate-200 bg-white p-[3px]">
        {[6, 12].map((r) => (
          <Link
            key={r}
            href={href(month, r)}
            aria-current={r === range ? "true" : undefined}
            className={`flex h-9 items-center rounded-[7px] px-3.5 text-sm ${
              r === range ? "bg-indigo-50 font-semibold text-indigo-700" : "font-medium text-slate-600 hover:bg-slate-50"
            }`}
          >
            {r} months
          </Link>
        ))}
      </nav>
    </div>
  );
}
