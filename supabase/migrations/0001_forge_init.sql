-- FORGE database: one JSON document per user per path (profile, days/2026-12-01, weeks/..., workouts/<id>, lib/foods, coach/chat).
-- Row-level security makes every row readable and writable only by the user who owns it.

create table if not exists public.user_docs (
  user_id    uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  path       text        not null check (char_length(path) between 1 and 200),
  data       jsonb       not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, path)
);

alter table public.user_docs enable row level security;

create policy "Users read their own docs"   on public.user_docs for select using (auth.uid() = user_id);
create policy "Users insert their own docs" on public.user_docs for insert with check (auth.uid() = user_id);
create policy "Users update their own docs" on public.user_docs for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users delete their own docs" on public.user_docs for delete using (auth.uid() = user_id);

-- Per-user daily AI call counter, used by the `forge` edge function to cap costs.
-- No policies: only the server (service role) can read or write it.
create table if not exists public.ai_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  day     date not null,
  count   int  not null default 0,
  primary key (user_id, day)
);
alter table public.ai_usage enable row level security;
