create table public.wallets (
  workspace_id uuid primary key references public.workspaces(id) on delete cascade,
  balance      integer not null default 0,
  reserved     integer not null default 0,
  updated_at   timestamptz not null default now(),
  constraint reserved_non_negative check (reserved >= 0)
);

alter table public.wallets enable row level security;

create policy "Users can view own wallet"
  on public.wallets for select
  using (
    exists (
      select 1 from public.workspaces w
      where w.id = workspace_id and w.created_by = auth.uid()
    )
  );

alter table public.jobs
  add column billing_status text not null default 'none',
  add column actual_duration_s real;

alter table public.jobs
  add constraint jobs_billing_status_check
  check (billing_status in ('none', 'reserved', 'captured', 'released'));

create or replace function public.reserve_credits(
  p_workspace_id uuid,
  p_job_id uuid,
  p_amount integer
)
returns jsonb
language plpgsql
security definer
as $$
declare
  w public.wallets%rowtype;
begin
  select * into w
    from public.wallets
    where workspace_id = p_workspace_id
    for update;

  if not found then
    raise exception 'WALLET_NOT_FOUND'
      using hint = 'No wallet exists for this workspace';
  end if;

  if (w.balance - w.reserved) < p_amount then
    raise exception 'INSUFFICIENT_CREDITS'
      using hint = 'Available credits: ' || (w.balance - w.reserved) || ', required: ' || p_amount;
  end if;

  update public.wallets
    set reserved = reserved + p_amount,
        updated_at = now()
    where workspace_id = p_workspace_id;

  update public.jobs
    set billing_status = 'reserved'
    where id = p_job_id;

  return jsonb_build_object(
    'balance', w.balance,
    'reserved', w.reserved + p_amount,
    'available', w.balance - w.reserved - p_amount
  );
end;
$$;

create or replace function public.capture_credits(
  p_job_id uuid,
  p_final_amount integer
)
returns void
language plpgsql
security definer
as $$
declare
  v_workspace_id uuid;
  v_reserved_amount integer;
begin
  select workspace_id, credit_cost
    into v_workspace_id, v_reserved_amount
    from public.jobs
    where id = p_job_id and billing_status = 'reserved'
    for update;

  if not found then
    raise exception 'JOB_NOT_RESERVABLE'
      using hint = 'Job not found or billing_status is not reserved';
  end if;

  update public.wallets
    set balance = balance - p_final_amount,
        reserved = reserved - coalesce(v_reserved_amount, 0),
        updated_at = now()
    where workspace_id = v_workspace_id;

  update public.jobs
    set billing_status = 'captured',
        credit_cost = p_final_amount
    where id = p_job_id;
end;
$$;

create or replace function public.release_credits(
  p_job_id uuid
)
returns void
language plpgsql
security definer
as $$
declare
  v_workspace_id uuid;
  v_reserved_amount integer;
begin
  select workspace_id, credit_cost
    into v_workspace_id, v_reserved_amount
    from public.jobs
    where id = p_job_id and billing_status = 'reserved'
    for update;

  if not found then
    return;
  end if;

  update public.wallets
    set reserved = reserved - coalesce(v_reserved_amount, 0),
        updated_at = now()
    where workspace_id = v_workspace_id;

  update public.jobs
    set billing_status = 'released'
    where id = p_job_id;
end;
$$;
