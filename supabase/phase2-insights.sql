-- Phase 2: Insights page.
-- Run this once in the Supabase dashboard (SQL Editor -> New query -> paste -> Run),
-- after schema.sql. Safe to re-run.

-- ---------------------------------------------------------------------------
-- 1. Fixed-cost flag on categories (Rent by default)
-- ---------------------------------------------------------------------------
-- Fixed categories are left out of the daily average, top category, calendar colours
-- and day comparisons on the Insights page, and counted once in the month's projection.

alter table public.categories
  add column if not exists is_fixed boolean not null default false;

update public.categories set is_fixed = true where name = 'Rent';

-- New users: Rent is created as a fixed cost.
create or replace function public.create_default_categories()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.categories (user_id, name, icon, color, is_fixed) values
    (new.id, 'Food',          '🍔', '#f97316', false),
    (new.id, 'Groceries',     '🛒', '#84cc16', false),
    (new.id, 'Transport',     '🚗', '#3b82f6', false),
    (new.id, 'Rent',          '🏠', '#8b5cf6', true),
    (new.id, 'Bills',         '💡', '#eab308', false),
    (new.id, 'Shopping',      '🛍️', '#ec4899', false),
    (new.id, 'Health',        '💊', '#10b981', false),
    (new.id, 'Entertainment', '🎬', '#06b6d4', false),
    (new.id, 'Other',         '📦', '#64748b', false);
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- 2. Monthly totals for the trend chart
-- ---------------------------------------------------------------------------
-- PostgREST returns at most 1000 rows per request, so a year of raw expenses could be
-- cut off; grouped totals cannot. "security invoker" keeps Row Level Security in force,
-- so each user only ever sums their own expenses.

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

-- ---------------------------------------------------------------------------
-- 3. Fixed-category spend per month (for the projection on the trend chart)
-- ---------------------------------------------------------------------------

create or replace function public.monthly_fixed_totals(p_from date, p_to date)
returns table (month text, total_paise bigint)
language sql stable security invoker set search_path = ''
as $$
  select to_char(e.date, 'YYYY-MM') as month,
         sum(e.amount_paise)::bigint as total_paise
  from public.expenses e
  join public.categories c on c.id = e.category_id
  where c.is_fixed and e.date between p_from and p_to
  group by 1
  order by 1
$$;

grant execute on function public.monthly_totals(date, date) to authenticated;
grant execute on function public.monthly_fixed_totals(date, date) to authenticated;
