create table if not exists public.user_actors (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id),
  workspace_id uuid not null references public.workspaces(id),
  image_url    text not null,
  name         text,
  created_at   timestamptz default now()
);

alter table public.user_actors enable row level security;

create policy "user_actors_select" on public.user_actors for select using (
  user_id = auth.uid()
);

create policy "user_actors_insert" on public.user_actors for insert with check (
  user_id = auth.uid()
);

create policy "user_actors_delete" on public.user_actors for delete using (
  user_id = auth.uid()
);

