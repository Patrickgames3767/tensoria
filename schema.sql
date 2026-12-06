-- Tensoria: progress table with row-level security.
-- Run this once in Supabase → SQL Editor.

create table if not exists public.progress (
  user_id uuid not null primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.progress enable row level security;

-- Each signed-in user can read and write only their own row.
drop policy if exists "own row select" on public.progress;
create policy "own row select" on public.progress
  for select using (auth.uid() = user_id);

drop policy if exists "own row upsert" on public.progress;
create policy "own row upsert" on public.progress
  for insert with check (auth.uid() = user_id);

drop policy if exists "own row update" on public.progress;
create policy "own row update" on public.progress
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- The client stores everything inside the `data` jsonb blob:
-- { done: {"0-0-0":1,...}, xp: number, streak: number, last: "YYYY-MM-DD", badges: ["first",...] }
