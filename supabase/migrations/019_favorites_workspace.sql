drop policy if exists "favorites_select" on public.actor_favorites;
drop policy if exists "favorites_insert" on public.actor_favorites;
drop policy if exists "favorites_delete" on public.actor_favorites;

truncate public.actor_favorites;

alter table public.actor_favorites drop constraint if exists actor_favorites_pkey;
alter table public.actor_favorites drop column if exists user_id;
alter table public.actor_favorites add column if not exists workspace_id uuid not null references public.workspaces(id);
alter table public.actor_favorites add column if not exists favorited_by uuid references auth.users(id);
alter table public.actor_favorites add primary key (workspace_id, actor_id);

create policy "fav_select" on public.actor_favorites for select using (
  workspace_id in (select id from public.workspaces where created_by = auth.uid())
);

create policy "fav_insert" on public.actor_favorites for insert with check (
  workspace_id in (select id from public.workspaces where created_by = auth.uid())
);

create policy "fav_delete" on public.actor_favorites for delete using (
  workspace_id in (select id from public.workspaces where created_by = auth.uid())
);
