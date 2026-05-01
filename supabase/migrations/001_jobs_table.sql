create table public.jobs (
  id              uuid primary key default gen_random_uuid(),
  workspace_id    uuid not null references public.workspaces(id) on delete cascade,
  user_id         uuid not null references auth.users(id) on delete cascade,

  tool            text not null,
  model_id        text not null,
  vendor          text not null,
  prompt          text not null default '',
  payload         jsonb not null default '{}',

  vendor_job_id   text,

  status          text not null default 'queued'
                  check (status in ('queued', 'running', 'succeeded', 'failed')),
  error_message   text,

  result_urls     text[] not null default '{}',
  result_type     text
                  check (result_type is null or result_type in ('image', 'video')),

  created_at      timestamptz not null default now(),
  started_at      timestamptz,
  completed_at    timestamptz,
  dispatched_at   timestamptz
);

create index idx_jobs_active
  on public.jobs (workspace_id, status)
  where status in ('queued', 'running');

create index idx_jobs_vendor_dispatch
  on public.jobs (vendor, dispatched_at)
  where dispatched_at is not null;

create index idx_jobs_vendor_job_id
  on public.jobs (vendor_job_id)
  where vendor_job_id is not null;

create index idx_jobs_queued_drain
  on public.jobs (created_at)
  where status = 'queued' and vendor_job_id is null;

create index idx_jobs_workspace_created
  on public.jobs (workspace_id, created_at desc);

alter table public.jobs enable row level security;

create policy "Users can view workspace jobs"
  on public.jobs for select
  using (auth.uid() is not null);

create policy "Users can create jobs"
  on public.jobs for insert
  with check (auth.uid() = user_id);
