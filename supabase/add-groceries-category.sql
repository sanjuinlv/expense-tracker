-- One-time backfill: give every existing user a "Groceries" category.
-- New sign-ups get it automatically from the trigger in schema.sql.
-- Safe to re-run: users who already have a category named "Groceries" are skipped.

insert into public.categories (user_id, name, icon, color)
select u.id, 'Groceries', '🛒', '#84cc16'
from auth.users u
on conflict (user_id, name) do nothing;
