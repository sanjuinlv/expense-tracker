/**
 * Pure calculations for the Insights page. No database access and no React, so this
 * module can be used from Server and Client Components and tested on its own.
 * All money is in paise.
 */
import { daysInMonth, PAYMENT_METHODS, shiftMonth, type Expense, type PaymentMethod } from "./format";

export type Row = Pick<Expense, "amount_paise" | "date" | "category_id" | "person_id" | "payment_method">;

/** Day of the month (1–31) of a YYYY-MM-DD date. */
export function dayOf(date: string) {
  return Number(date.slice(8, 10));
}

/**
 * Days of `month` that have happened as of `today`: the whole month if it is in the past,
 * today's day number if it is the current month, 0 if it is in the future.
 */
export function daysElapsed(month: string, today: string): number {
  const current = today.slice(0, 7);
  if (month < current) return daysInMonth(month);
  if (month > current) return 0;
  return dayOf(today);
}

/** Rows dated on or before `day` of their month. */
export function upToDay<T extends Pick<Row, "date">>(rows: T[], day: number): T[] {
  return rows.filter((r) => dayOf(r.date) <= day);
}

export function sumPaise(rows: Pick<Row, "amount_paise">[]): number {
  return rows.reduce((sum, r) => sum + r.amount_paise, 0);
}

export function isFixed(row: Pick<Row, "category_id">, fixedIds: Set<string>): boolean {
  return row.category_id !== null && fixedIds.has(row.category_id);
}

/** Spend per day of the month; index 0 is day 1. */
export function dailyTotals(
  rows: Row[],
  days: number,
  opts: { excludeFixed?: Set<string> } = {},
): number[] {
  const totals = new Array<number>(days).fill(0);
  for (const r of rows) {
    if (opts.excludeFixed && isFixed(r, opts.excludeFixed)) continue;
    const i = dayOf(r.date) - 1;
    if (i >= 0 && i < days) totals[i] += r.amount_paise;
  }
  return totals;
}

export function cumulative(values: number[]): number[] {
  let running = 0;
  return values.map((v) => (running += v));
}

/**
 * Month-end estimate: fixed costs are counted once, everything else continues at the
 * daily rate so far.
 */
export function projectFromTotals(total: number, fixed: number, elapsed: number, days: number): number {
  if (elapsed <= 0) return total;
  return fixed + ((total - fixed) / elapsed) * days;
}

export function projection(rows: Row[], fixedIds: Set<string>, elapsed: number, days: number): number {
  const fixed = sumPaise(rows.filter((r) => isFixed(r, fixedIds)));
  return projectFromTotals(sumPaise(rows), fixed, elapsed, days);
}

/** Show a projection only once there are a few days of data to project from. */
export const MIN_DAYS_FOR_PROJECTION = 3;

export type CategoryTotal = {
  categoryId: string | null;
  total: number;
  /** Same-period total for the previous month, or null when there is nothing to compare with. */
  prev: number | null;
  share: number;
};

/** Totals per category (null = uncategorized), largest first. */
export function byCategory(rows: Row[], prevRows: Row[] | null): CategoryTotal[] {
  const totals = new Map<string | null, number>();
  for (const r of rows) totals.set(r.category_id, (totals.get(r.category_id) ?? 0) + r.amount_paise);
  const prevTotals = new Map<string | null, number>();
  for (const r of prevRows ?? []) prevTotals.set(r.category_id, (prevTotals.get(r.category_id) ?? 0) + r.amount_paise);

  const all = sumPaise(rows);
  return [...totals]
    .map(([categoryId, total]) => ({
      categoryId,
      total,
      prev: prevRows ? (prevTotals.get(categoryId) ?? 0) : null,
      share: all > 0 ? total / all : 0,
    }))
    .sort((a, b) => b.total - a.total);
}

export type MethodTotal = { method: PaymentMethod; total: number; count: number; share: number };

/** Totals per payment method, largest first; methods with no spend are left out. */
export function byPaymentMethod(rows: Row[]): MethodTotal[] {
  const all = sumPaise(rows);
  return PAYMENT_METHODS.map((method) => {
    const mine = rows.filter((r) => r.payment_method === method);
    const total = sumPaise(mine);
    return { method, total, count: mine.length, share: all > 0 ? total / all : 0 };
  })
    .filter((m) => m.total > 0)
    .sort((a, b) => b.total - a.total);
}

export type PersonTotal = { personId: string | null; total: number; count: number; share: number };

/** Totals per person (null = unassigned), largest first. */
export function byPerson(rows: Row[]): PersonTotal[] {
  const totals = new Map<string | null, { total: number; count: number }>();
  for (const r of rows) {
    const t = totals.get(r.person_id) ?? { total: 0, count: 0 };
    totals.set(r.person_id, { total: t.total + r.amount_paise, count: t.count + 1 });
  }
  const all = sumPaise(rows);
  return [...totals]
    .map(([personId, t]) => ({ personId, ...t, share: all > 0 ? t.total / all : 0 }))
    .sort((a, b) => b.total - a.total);
}

export type Change = { pct: number; dir: "up" | "down" | "flat" };

/**
 * Whole-number percentage change. Null when there is nothing to compare against
 * (no previous data, or the previous value was zero).
 */
export function percentChange(cur: number, prev: number | null): Change | null {
  if (prev === null || prev === 0) return null;
  const pct = Math.round(((cur - prev) / prev) * 100);
  return { pct: Math.abs(pct), dir: pct > 0 ? "up" : pct < 0 ? "down" : "flat" };
}

/** Calendar colour level, relative to this month's non-fixed daily average. */
export function calendarLevel(dayNonFixed: number, avgNonFixed: number): 0 | 1 | 2 | 3 | 4 {
  if (dayNonFixed <= 0) return 0;
  if (avgNonFixed <= 0) return 4;
  if (dayNonFixed <= 0.5 * avgNonFixed) return 1;
  if (dayNonFixed <= avgNonFixed) return 2;
  if (dayNonFixed <= 2 * avgNonFixed) return 3;
  return 4;
}

/** Every month from `from` to `to` (YYYY-MM, inclusive), with missing months as 0. */
export function fillMonths(
  rows: { month: string; total_paise: number }[],
  from: string,
  to: string,
): { month: string; total: number }[] {
  const byMonth = new Map(rows.map((r) => [r.month, Number(r.total_paise)]));
  const out: { month: string; total: number }[] = [];
  for (let m = from; m <= to; m = shiftMonth(m, 1)) out.push({ month: m, total: byMonth.get(m) ?? 0 });
  return out;
}

/**
 * The months shown on the trend chart: `range` months ending at the selected month, or at
 * the current month when the selected month is within the last `range` months.
 */
export function trendWindow(selected: string, current: string, range: number) {
  const recent = selected <= current && selected > shiftMonth(current, -range);
  const to = recent ? current : selected;
  return { from: shiftMonth(to, -(range - 1)), to };
}

/** A round number at or above `value` for the top of a chart axis. */
export function niceMax(value: number): number {
  if (value <= 0) return 1;
  const power = Math.pow(10, Math.floor(Math.log10(value)));
  for (const step of [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) {
    if (step * power >= value) return step * power;
  }
  return 10 * power;
}
