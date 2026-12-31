-- "Spent for": who each expense was for.
-- Run this once in the Supabase dashboard (SQL Editor -> New query -> paste -> Run),
-- after schema.sql and phase2-insights.sql, and BEFORE deploying the app code that uses it.
-- Safe to re-run. If you ever re-run schema.sql, run this file again afterwards:
-- schema.sql resets the "Own expenses" policy to a version without the person check.

begin;

-- ---------------------------------------------------------------------------
-- 1. People
-- ---------------------------------------------------------------------------
-- Listed by sort_order, then created_at. The first person is the default on the
-- Add expense form. People added in the app get the default sort_order, so they come last.

create table if not exists public.people (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name        text not null check (name = btrim(name) and char_length(name) between 1 and 24),
  sort_order  int not null default 100,
  created_at  timestamptz not null default now()
);

-- One person per name, ignoring case ("Mom" and "mom" are the same person).
create unique index if not exists people_user_name_idx on public.people (user_id, lower(name));

alter table public.people enable row level security;

drop policy if exists "Own people" on public.people;
create policy "Own people" on public.people
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.people to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Person on each expense
-- ---------------------------------------------------------------------------
-- Null means "Unassigned", so existing expenses need no update. Deleting a person
-- makes their expenses Unassigned.

alter table public.expenses
  add column if not exists person_id uuid references public.people (id) on delete set null;

drop policy if exists "Own expenses" on public.expenses;
create policy "Own expenses" on public.expenses
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    -- An expense may only point at one of the user's own categories and people.
    and (
      category_id is null
      or exists (
        select 1 from public.categories c
        where c.id = category_id and c.user_id = (select auth.uid())
      )
    )
    and (
      person_id is null
      or exists (
        select 1 from public.people p
        where p.id = person_id and p.user_id = (select auth.uid())
      )
    )
  );

-- ---------------------------------------------------------------------------
-- 3. Default people
-- ---------------------------------------------------------------------------

-- New users: created automatically on sign-up, like the default categories.
create or replace function public.create_default_people()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.people (user_id, name, sort_order) values
    (new.id, 'Me',      1),
    (new.id, 'Family',  2),
    (new.id, 'Friends', 3),
    (new.id, 'Other',   4);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_people on auth.users;
create trigger on_auth_user_created_people
  after insert on auth.users
  for each row execute function public.create_default_people();

-- Existing users: only those with no people yet, so a re-run never brings back
-- someone who was renamed or deleted.
insert into public.people (user_id, name, sort_order)
select u.id, d.name, d.sort_order
from auth.users u
cross join (values ('Me', 1), ('Family', 2), ('Friends', 3), ('Other', 4)) as d (name, sort_order)
where not exists (select 1 from public.people p where p.user_id = u.id);

commit;
