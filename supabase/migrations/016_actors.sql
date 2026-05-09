create table if not exists public.actors (
  id           uuid primary key default gen_random_uuid(),
  name         text not null,
  image_url    text not null,
  gender       text not null check (gender in ('female', 'male')),
  age_range    text not null check (age_range in ('18-25', '25-35', '35+')),
  vertical     text not null,
  created_by   uuid references auth.users(id),
  workspace_id uuid references public.workspaces(id),
  sort_order   int default 0,
  active       boolean default true,
  created_at   timestamptz default now()
);

alter table public.actors enable row level security;

create policy "actors_select" on public.actors for select using (
  created_by is null or created_by = auth.uid()
);

create policy "actors_insert" on public.actors for insert with check (
  created_by = auth.uid()
);

create policy "actors_delete" on public.actors for delete using (
  created_by = auth.uid()
);

create index if not exists idx_actors_system on public.actors (sort_order) where created_by is null and active = true;
create index if not exists idx_actors_user on public.actors (created_by) where created_by is not null;

create table if not exists public.actor_favorites (
  user_id    uuid not null references auth.users(id),
  actor_id   uuid not null references public.actors(id) on delete cascade,
  created_at timestamptz default now(),
  primary key (user_id, actor_id)
);

alter table public.actor_favorites enable row level security;

create policy "favorites_select" on public.actor_favorites for select using (
  user_id = auth.uid()
);

create policy "favorites_insert" on public.actor_favorites for insert with check (
  user_id = auth.uid()
);

create policy "favorites_delete" on public.actor_favorites for delete using (
  user_id = auth.uid()
);

insert into storage.buckets (id, name, public)
values ('actors', 'actors', true)
on conflict (id) do nothing;

create policy "actors_storage_read" on storage.objects for select using (
  bucket_id = 'actors'
);

create policy "actors_storage_upload" on storage.objects for insert with check (
  bucket_id = 'actors' and auth.role() = 'authenticated'
);

create policy "actors_storage_delete" on storage.objects for delete using (
  bucket_id = 'actors' and auth.role() = 'authenticated'
);
