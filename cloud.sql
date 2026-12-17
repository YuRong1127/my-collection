create table if not exists public.collections (user_id uuid primary key references auth.users(id) on delete cascade, data jsonb not null, revision bigint not null default 1);
alter table public.collections enable row level security;
create policy "read own" on public.collections for select to authenticated using (auth.uid() = user_id);
create policy "insert own" on public.collections for insert to authenticated with check (auth.uid() = user_id);
create policy "update own" on public.collections for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
