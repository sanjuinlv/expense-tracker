-- Expense Tracker schema (step 1)
-- Run this once in the Supabase dashboard: SQL Editor -> New query -> paste -> Run.

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table if not exists public.categories (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 40),
  icon        text not null default '📦',
  color       text not null default '#64748b',
  created_at  timestamptz not null default now(),
  unique (user_id, name)
);

create table if not exists public.expenses (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- Money is stored as whole paise (₹450.50 = 45050) to avoid floating-point errors.
  amount_paise    bigint not null check (amount_paise > 0),
  date            date not null default current_date,
  category_id     uuid references public.categories (id) on delete set null,
  payment_method  text not null default 'UPI'
                  check (payment_method in ('Cash', 'Card', 'UPI', 'Bank')),
  note            text not null default '' check (char_length(note) <= 200),
  created_at      timestamptz not null default now()
);

create index if not exists expenses_user_date_idx on public.expenses (user_id, date desc);
create index if not exists categories_user_idx on public.categories (user_id);

-- ---------------------------------------------------------------------------
-- Row Level Security: every user can only see and change their own rows.
-- ---------------------------------------------------------------------------

alter table public.categories enable row level security;
alter table public.expenses enable row level security;

drop policy if exists "Own categories" on public.categories;
create policy "Own categories" on public.categories
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Own expenses" on public.expenses;
create policy "Own expenses" on public.expenses
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    -- An expense may only point at one of the user's own categories.
    and (
      category_id is null
      or exists (
        select 1 from public.categories c
        where c.id = category_id and c.user_id = (select auth.uid())
      )
    )
  );

-- ---------------------------------------------------------------------------
-- Default categories, created automatically when a new user signs up.
-- ---------------------------------------------------------------------------

create or replace function public.create_default_categories()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.categories (user_id, name, icon, color) values
    (new.id, 'Food',          '🍔', '#f97316'),
    (new.id, 'Groceries',     '🛒', '#84cc16'),
    (new.id, 'Transport',     '🚗', '#3b82f6'),
    (new.id, 'Rent',          '🏠', '#8b5cf6'),
    (new.id, 'Bills',         '💡', '#eab308'),
    (new.id, 'Shopping',      '🛍️', '#ec4899'),
    (new.id, 'Health',        '💊', '#10b981'),
    (new.id, 'Entertainment', '🎬', '#06b6d4'),
    (new.id, 'Other',         '📦', '#64748b');
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.create_default_categories();
