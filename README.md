# 💰 Expense Tracker

A personal expense tracker built with Next.js 16, Tailwind CSS and Supabase.

## Features (step 1)

- Email + password login (Supabase Auth); each user only sees their own data (Row Level Security)
- Add, edit and delete expenses: amount, category, payment method (UPI/Card/Cash/Bank), date, note
- Expense list grouped by day with daily subtotals and a monthly total
- Month navigation, category filter and note search
- Default categories created on sign-up; add, rename, recolor or delete your own
- Mobile-friendly layout with a floating "+" button

## Setup

1. **Create a Supabase project** at https://supabase.com.
2. **Create the database tables:** in the Supabase dashboard open **SQL Editor → New query**,
   paste the contents of [`supabase/schema.sql`](supabase/schema.sql) and click **Run**.
   If you already have users from before the Groceries category was added, also run
   [`supabase/add-groceries-category.sql`](supabase/add-groceries-category.sql) once.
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

## Project structure

```
supabase/schema.sql             Tables, Row Level Security policies, default-category trigger
src/proxy.ts                    Refreshes the Supabase session; redirects signed-out users to /login
src/lib/supabase/server.ts      Supabase client for Server Components and Server Actions
src/lib/auth.ts                 requireUser() — used by every page and action that touches data
src/lib/format.ts               Shared types, ₹ formatting, amount parsing, date helpers
src/app/login/                  Login / sign-up page and auth actions
src/app/auth/callback/          Handles email confirmation links
src/app/(app)/page.tsx          Expense list (month view, filters, totals)
src/app/(app)/expenses/         Add / edit / delete expense pages and actions
src/app/(app)/categories/       Category management
src/components/                 ExpenseForm, ConfirmSubmit
```

Amounts are stored as whole paise (`amount_paise`, e.g. ₹450.50 → `45050`) to avoid rounding errors.
