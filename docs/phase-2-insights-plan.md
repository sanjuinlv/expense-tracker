# Phase 2 — Insights page: implementation plan

**Goal:** add an `/insights` page with charts and summaries of spending: monthly trend, category
breakdown, spending pace, payment methods, a daily-spending calendar with day details, and the
largest expenses.

**Design reference:** "Expense tracker insights mockup", Insights dashboard (final) artboard, on the
Claude design canvas (https://claude.ai/artifact/DSFS3DBfFhdME8GhKxQkB5). The original layout came from
the Claude Design canvas "Expense Tracker — Insights" (https://claude.ai/artifact/EhgKxUrGEcp5hNsKLPk1gq),
including its "Daily spending: day selected" artboard.

**Out of scope (see `TODO.md`):** "What stands out" card, budgets, mobile bottom sheet for day details.

> **Before writing code:** this project runs Next.js 16.4, which has breaking changes compared with
> earlier versions. Read the relevant guides in `node_modules/next/dist/docs/` (see `AGENTS.md`), in particular
> Server Components, `searchParams`, Suspense/streaming and Client Components. Follow the existing patterns
> in `src/app/(app)/page.tsx` (async `searchParams` promise, `Suspense`, `requireUser()`).

---

## 1. Page overview

Route: `src/app/(app)/insights/page.tsx` → `/insights?month=YYYY-MM&range=6|12`

| Param   | Default            | Notes                                               |
|---------|--------------------|-----------------------------------------------------|
| `month` | current IST month  | same validation as the home page (`/^\d{4}-\d{2}$/`) |
| `range` | `6`                | `6` or `12`; only affects the Monthly trend chart   |

Layout (container `max-w-5xl` / 1024px; cards wrap to one column on small screens):

```
Header: Expenses · Insights (active) · Categories · + Add expense · Sign out
[‹ December 2026 ›]                               [6 months | 12 months]
[Spent this month] [vs November] [Daily average] [Top category]        ← 4 KPI cards
[Monthly trend ............ 3/5] [By category ............. 2/5]
[Spending pace ............ 3/5] [Paid by ................. 2/5]
[Daily spending ........... 2/5] [Largest expenses ........ 3/5]
```

Use flex rows with `flex-wrap`, e.g. `flex-[3_1_520px]` and `flex-[2_1_340px]`, `min-w-0`, `items-start`.

---

## 2. Key rules (decided in design review)

1. **Same-period comparison.** For the current (in-progress) month, every "vs last month" number
   compares days `1..today` against days `1..min(today, daysInPrevMonth)` of the previous month.
   Past months compare full month vs full month.
2. **Fixed costs (Rent) handled separately.** Categories get an `is_fixed` flag (Rent = true by default).
   - Daily average = non-fixed spend ÷ days elapsed. Label: "Excluding Rent · N days" (list the fixed
     category names).
   - Top category = largest **non-fixed** category.
   - Calendar colour uses non-fixed spend only; days with a fixed expense show a 🏠 marker (the category
     icon).
   - Day-detail comparison ignores fixed expenses, and says so.
3. **Projection (current month only):**
   `projected = fixedSpentThisMonth + (nonFixedSpent / daysElapsed) × daysInMonth`.
   Shown as "on pace for ~₹62.1k" and as a dashed "ghost" segment on the current month's trend bar.
4. **Colours.** Category charts use each category's own colour. Trend/pace use indigo
   (`#4F46E5` selected, `#A5B4FC` other months, `#818CF8` hover). Average line amber `#D97706`, dashed.
   Payment methods: UPI `#4F46E5`, Bank `#A5B4FC`, Card `#0F766E`, Cash `#64748B`.
   Change ▲ = `#B45309` (spent more), ▼ = `#047857` (spent less), always with the arrow, never colour alone.
5. **Calendar colour scale** is relative to this month's non-fixed daily average `a`:
   0 → `#F1F5F9`; ≤0.5a → `#C7D2FE`; ≤a → `#A5B4FC`; ≤2a → `#4F46E5`; >2a → `#312E81`
   (white text on the two darkest). Future days: white with dashed border, not clickable.
6. **Money** stays in paise everywhere until formatting. Add `formatINRCompact()` for axes
   (₹950, ₹1.2k, ₹48k, ₹3.4L, ₹1.1Cr).

---

## 3. Database changes — `supabase/phase2-insights.sql`

Run once in the Supabase SQL editor (add a step to the README).

```sql
-- 1. Fixed-cost flag on categories
alter table public.categories
  add column if not exists is_fixed boolean not null default false;
update public.categories set is_fixed = true where name = 'Rent';

-- Default categories for new users: update create_default_categories() so Rent is inserted
-- with is_fixed = true (re-create the function with the extra column).

-- 2. Monthly totals for the trend chart (RLS still applies: security invoker)
create or replace function public.monthly_totals(p_from date, p_to date)
returns table (month text, total_paise bigint, txn_count int)
language sql stable security invoker set search_path = ''
as $$
  select to_char(e.date, 'YYYY-MM') as month,
         sum(e.amount_paise)::bigint as total_paise,
         count(*)::int              as txn_count
  from public.expenses e
  where e.date between p_from and p_to
  group by 1
  order by 1
$$;

-- 3. Fixed-category spend per month (for the projected ghost bar and fixed-cost labels)
create or replace function public.monthly_fixed_totals(p_from date, p_to date)
returns table (month text, total_paise bigint)
language sql stable security invoker set search_path = ''
as $$
  select to_char(e.date, 'YYYY-MM'), sum(e.amount_paise)::bigint
  from public.expenses e
  join public.categories c on c.id = e.category_id
  where c.is_fixed and e.date between p_from and p_to
  group by 1
$$;
```

Why an RPC: PostgREST returns at most **1000 rows** per request by default. Twelve months of raw rows
can exceed that; grouped totals cannot. Everything else uses raw rows for **two months only**
(selected + previous), which stays well under the limit. Still, **check `count` and warn** if a month
ever returns 1000 rows.

---

## 4. Data loading (server) — `src/app/(app)/insights/page.tsx`

All in one `Promise.all` after `requireUser()`:

| Query | Used for |
|-------|----------|
| `categories` (`id, name, icon, color, is_fixed`) | everything |
| `expenses` for selected month (`id, amount_paise, date, category_id, payment_method, note`) | KPIs, categories, pace, paid by, calendar, day detail, largest |
| `expenses` for previous month (same columns) | same-period comparisons, pace (last month line) |
| `rpc('monthly_totals', { p_from, p_to })` for the trend window | Monthly trend + table |
| `rpc('monthly_fixed_totals', …)` for the current month | projection ghost bar |

Trend window: `range` months ending at the selected month; if the selected month is the current month or
within the last `range` months, end at the current month. Fill missing months with 0.

---

## 5. Pure calculations — `src/lib/insights.ts`

No database access, so it can be unit-tested. Suggested functions:

```ts
type Row = Pick<Expense, "amount_paise" | "date" | "category_id" | "payment_method">;

daysElapsed(month: string, today: string): number          // full month if past, today's day if current
upToDay(rows: Row[], day: number): Row[]
sumPaise(rows: Row[]): number
isFixed(row: Row, fixedIds: Set<string>): boolean
dailyTotals(rows: Row[], daysInMonth: number, opts?: { excludeFixed?: Set<string> }): number[]
cumulative(values: number[]): number[]
projection(rows, fixedIds, daysElapsed, daysInMonth): number
byCategory(rows, prevRows): { categoryId: string | null; total: number; prev: number; share: number }[]
byPaymentMethod(rows): { method: PaymentMethod; total: number; count: number; share: number }[]
percentChange(cur: number, prev: number | null): { pct: number; dir: "up" | "down" | "flat" } | null
calendarLevel(dayNonFixed: number, avgNonFixed: number): 0 | 1 | 2 | 3 | 4
fillMonths(rows: { month: string; total_paise: number }[], from: string, to: string)
niceMax(value: number): number                              // axis top: 1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10 × 10^n
```

Add to `src/lib/format.ts`: `formatINRCompact(paise)`, `daysInMonth(month)`, `formatLongDay(date)`
("Saturday, 12 December").

Update the `Category` type with `is_fixed: boolean`.

---

## 6. Components — `src/components/insights/`

Charts are **hand-drawn SVG** (no chart library). They scale with `viewBox`, and labels and hit targets are HTML
positioned over the SVG in `%` (wrapper with `aspect-ratio` equal to the viewBox).

| Component | Server/Client | Notes |
|-----------|---------------|-------|
| `KpiCards.tsx` | Server | 4 cards: Spent (count · on pace for), vs prev (▲/▼ %, "₹X by 19 Nov"), Daily average (excl. fixed), Top category (excl. fixed). Truncate long values with ellipsis. |
| `MonthlyTrend.tsx` | **Client** | Bars (rounded top 4–5px, selected/other/hover colours), dashed ghost for projection, amber average line (complete months only), y-axis 0 / ⅓ / ⅔ / max. Hover/focus → readout line above the chart. Click bar → `router.push('/insights?month=…&range=…')`. "Show table" toggle → `<table>` with Month / Spent / vs previous month. Each bar is a real `<button>` with an `aria-label`. |
| `CategoryBreakdown.tsx` | Server | Stacked share bar + rows (emoji in tinted circle, name, %, amount, ▲/▼ vs same period). Each row is a `<Link>` to `/?month=…&category=<id>` (`none` for uncategorized). |
| `SpendingPace.tsx` | **Client** | Cumulative line this month (solid indigo), last month (dashed slate), projection (dotted light indigo, current month only), end dot at today. Hover → crosshair + dots + readout ("₹28,400 by 12 Dec · ₹31,000 by 12 Nov"). Legend above. |
| `PaidBy.tsx` | Server | Stacked bar + 2×2 cards: amount, share %, number of expenses. Sorted by amount; colours fixed per method. |
| `DailyCalendar.tsx` | **Client** | Mon-first 7-column grid, leading blanks, colour levels (rule 5), fixed-cost marker, today ringed when selected. Clicking a day toggles the **day panel** in place: title, total · count, comparison with daily average (≥1.2× amber, ≤0.8× green, otherwise neutral), category split bar, expense rows (each links to `/expenses/[id]`), buttons "Open in Expenses list" and "+ Add expense on 12 Dec". Close with ✕, re-click or Esc (listen only while the panel is open). |
| `LargestExpenses.tsx` | Server | `<table>` of top 5–6 rows: Date, Note (fallback category name), Category, Paid by, Amount. Link "All of December" → `/?month=…`. |

Client components receive **already-computed plain data** (numbers, strings) from the server page, not
Supabase clients. Keep them small.

---

## 7. Other changes

- `src/app/(app)/layout.tsx`: add the "Insights" nav link (active state). The `main` is `max-w-2xl`; let
  the Insights page use a wider container (e.g. move the width class into each page, or give insights
  its own wrapper that breaks out to `max-w-5xl`). Keep the expense list narrow.
- `src/app/(app)/page.tsx`: optional small change, a "▲ 6% vs 1–19 Nov · Insights →" line on the summary
  card.
- `src/app/(app)/categories/`: add a "Fixed monthly cost" checkbox to `CategoryForm` and the actions.
- `src/app/(app)/insights/loading.tsx` (or reuse the group's `loading.tsx`) and an empty state
  ("No spending to chart yet" + "Add an expense").
- README: new setup step for `supabase/phase2-insights.sql`, feature list for Phase 2.

---

## 8. Build order (checklist)

- [ ] **1. SQL:** ~~write `supabase/phase2-insights.sql`~~ (done), run it, verify `select * from monthly_totals('2026-01-01','2026-12-31')` as a signed-in user returns only own data.
- [x] **2. Types & helpers:** `is_fixed` on `Category`; `formatINRCompact`, `daysInMonth`, `formatLongDay` in `format.ts`.
- [x] **3. `src/lib/insights.ts`:** pure functions from section 5.
- [x] **4. Route skeleton:** `insights/page.tsx` with params, `Suspense`, data loading, month nav, range toggle, empty state; nav link in layout; wider container.
- [x] **5. KPI cards + By category + Largest expenses** (server-only; quick wins).
- [x] **6. Monthly trend** (client): bars, ghost, average, hover readout, click-to-month, table toggle.
- [x] **7. Spending pace** (client).
- [x] **8. Paid by.**
- [x] **9. Daily calendar + day panel** (client).
- [x] **10. Categories page:** "Fixed monthly cost" checkbox.
- [ ] **11. Polish:** responsive check at 390px / 768px / 1280px, keyboard focus rings, `aria-label`s, empty months, months with only fixed costs, January (no previous month data), future month navigation.
- [x] **12. README + `npm run lint` + `npm run build`.**

---

## 9. Acceptance criteria

- `/insights` loads for a signed-in user; signed-out users are redirected to `/login`.
- All totals match the home page for the same month (sum of expenses).
- In the current month, "vs last month" uses the same number of days; past months use full months.
- Rent (any `is_fixed` category) is excluded from daily average, top category, calendar colour and day
  comparison, and counted once in the projection.
- Clicking a trend bar navigates to that month; 6/12 toggle updates the URL; table view shows the same
  numbers as the chart.
- Clicking a category row opens the expense list filtered by that month and category.
- Clicking a past or present calendar day opens the day panel with every expense of that day; future days
  are not clickable; ✕ / re-click / Esc closes it.
- Works at phone width (cards stack), all interactive elements reachable by keyboard, every chart has a
  text alternative (aria-label, readout or table).
- No new runtime dependencies; `npm run lint` and `npm run build` pass.

---

## 10. Edge cases to handle

- Month with no expenses → empty state per card (not empty axes).
- First month of data → no comparison ("No earlier data"), no last-month pace line.
- Day 1 of the current month → projection uses `daysElapsed = 1`; consider hiding projection until day 3.
- Expenses with `category_id = null` → "Uncategorized" (❔, `#94a3b8`).
- Category deleted (`on delete set null`) → falls into Uncategorized.
- Previous month shorter than today's day number (e.g. 30 Mar vs Feb) → compare against the whole previous month.
- Large amounts → compact axis labels; KPI values truncate with ellipsis.
