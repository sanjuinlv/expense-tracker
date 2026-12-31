# 💰 Expense Tracker

A personal expense tracker built with Next.js 16, Tailwind CSS and Supabase.

## Features (step 1)

- Email + password login (Supabase Auth); each user only sees their own data (Row Level Security)
- Add, edit and delete expenses: amount, category, who it was for, payment method (UPI/Card/Cash/Bank), date, note
- Expense list grouped by day with daily subtotals and a monthly total
- Month navigation, category and person filters, and note search
- Default categories created on sign-up; add, rename, recolor or delete your own
- **Spent for**: Me, Family, Friends and Other to start with; add, rename or delete people under
  Categories → People. Expenses with no person show as *Unassigned*
- Mobile-friendly layout with a floating "+" button

## Features (Phase 2: Insights)

The **Insights** page (`/insights?month=YYYY-MM&range=6|12`) charts your spending:

- Summary cards: spent this month (with a month-end projection), change vs last month, daily average
  and top category
- Monthly trend for the last 6 or 12 months, with the projection for the current month, an average line
  and a table view; click a bar to open that month
- Spending by category and by payment method; click a category to see its expenses
- Spending by person; click a person to see their expenses
- Spending pace: running total for this month against last month
- Daily-spending calendar; click a day to see its expenses
- Largest expenses of the month

How the numbers are worked out:

- **Same-period comparison.** For the month in progress, "vs last month" compares days 1 to today with
  the same days of last month (or all of last month, if it was shorter). Past months compare whole months.
- **Fixed costs.** Categories marked *Fixed monthly cost* on the Categories page (Rent by default) are left out
  of the daily average, top category, calendar colours and day comparisons, and counted once in the
  projection: `fixed spent so far + (other spending ÷ days so far) × days in month`. The projection shows
  from day 3 of the month.

## Setup

1. **Create a Supabase project** at https://supabase.com.
2. **Create the database tables:** in the Supabase dashboard open **SQL Editor → New query**,
   paste the contents of [`supabase/schema.sql`](supabase/schema.sql) and click **Run**.
   If you already have users from before the Groceries category was added, also run
   [`supabase/add-groceries-category.sql`](supabase/add-groceries-category.sql) once.
   Then run [`supabase/phase2-insights.sql`](supabase/phase2-insights.sql) the same way: it adds the
   *Fixed monthly cost* flag to categories (Rent is marked as fixed) and the `monthly_totals` /
   `monthly_fixed_totals` functions used by the Insights page. It is safe to run more than once.
   Finally run [`supabase/add-people.sql`](supabase/add-people.sql): it adds the `people` table and
   `person_id` on expenses. Run it before deploying the code that uses it, and again if you ever
   re-run `schema.sql`.
3. **Add your keys:**
   ```bash
   cp .env.local.example .env.local
   ```
   Then fill in `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   from **Project Settings → API Keys** (the legacy `anon` key also works).
4. **Configure email confirmation** (Supabase dashboard → **Authentication**):
   - Either turn off **Confirm email** under *Sign In / Providers → Email* so you're signed in right after creating your account, or
   - keep it on and add `http://localhost:3000/auth/callback` under *URL Configuration → Redirect URLs*.
5. **Run the app:**
   ```bash
   npm install
   npm run dev
   ```
   Open http://localhost:3000 and create your account.

> Tip: since this is a personal app, after creating your account you can turn off
> **Allow new users to sign up** in Supabase (Authentication → Sign In / Providers).

## Deploy and install on your phone

The app deploys to Vercel and installs on Android or iPhone from the browser as a web app.
See [docs/deploy-and-install.md](docs/deploy-and-install.md) for the step-by-step guide.

## Project structure

```
supabase/schema.sql             Tables, Row Level Security policies, default-category trigger
supabase/phase2-insights.sql    Fixed-cost flag on categories, monthly totals functions for Insights
supabase/add-people.sql         People ("Spent for"), person on each expense, default people
src/proxy.ts                    Refreshes the Supabase session; redirects signed-out users to /login
src/lib/supabase/server.ts      Supabase client for Server Components and Server Actions
src/lib/auth.ts                 requireUser() — used by every page and action that touches data
src/lib/format.ts               Shared types, ₹ formatting, amount parsing, date helpers
src/lib/insights.ts             Pure calculations for Insights (totals, comparisons, projection, calendar)
src/app/login/                  Login / sign-up page and auth actions
src/app/auth/callback/          Handles email confirmation links
src/app/(app)/page.tsx          Expense list (month view, filters, totals)
src/app/(app)/expenses/         Add / edit / delete expense pages and actions
src/app/(app)/categories/       Category management
src/app/(app)/people/           People management ("Spent for" options)
src/app/(app)/insights/         Insights dashboard (loads data, computes figures for the charts)
src/components/                 ExpenseForm, ConfirmSubmit, NavLinks, ManageTabs
src/components/insights/        Insights cards and hand-drawn SVG charts (no chart library)
```

Amounts are stored as whole paise (`amount_paise`, e.g. ₹450.50 → `45050`) to avoid rounding errors.
