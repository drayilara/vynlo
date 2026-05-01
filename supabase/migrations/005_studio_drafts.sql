
create table if not exists studio_drafts (
  user_id uuid references auth.users on delete cascade primary key,
  tool_per_media jsonb default '{"image": null, "video": null}',
  forms jsonb default '{}',
  tool_w integer default 380,
  updated_at timestamptz default now()
);

alter table studio_drafts enable row level security;

create policy "Users can manage their own drafts"
  on studio_drafts
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
