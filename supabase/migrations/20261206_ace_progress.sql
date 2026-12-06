-- Run once in the intended Supabase project. No secrets belong in GitHub.
begin;
create table if not exists public.ace_progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  revision bigint not null default 1 check (revision > 0),
  payload jsonb not null check (jsonb_typeof(payload) = 'object' and pg_column_size(payload) <= 8388608),
  updated_at timestamptz not null default now()
);
alter table public.ace_progress enable row level security;
revoke all on public.ace_progress from public, anon, authenticated;
grant select, insert, update on public.ace_progress to authenticated;
drop policy if exists ace_select_own on public.ace_progress;
drop policy if exists ace_insert_own on public.ace_progress;
drop policy if exists ace_update_own on public.ace_progress;
create policy ace_select_own on public.ace_progress for select to authenticated using ((select auth.uid()) = user_id);
create policy ace_insert_own on public.ace_progress for insert to authenticated with check ((select auth.uid()) = user_id);
create policy ace_update_own on public.ace_progress for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
commit;
-- Client updates must filter on both user_id AND the previously read revision.
-- An empty UPDATE result is a conflict, not an acknowledged write.
