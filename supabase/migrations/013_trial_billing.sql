alter table public.jobs
  add column billing_mode text not null default 'wallet'
  check (billing_mode in ('wallet', 'trial'));

create or replace function public.decrement_trial_credits(
  p_workspace_id uuid,
  p_amount integer
)
returns void
language plpgsql
security definer
as $$
declare
  v_credits integer;
begin
  select credits into v_credits
    from public.trial_credits
    where workspace_id = p_workspace_id
      and status = 'active'
    for update;

  if not found then
    raise exception 'NO_ACTIVE_TRIAL'
      using hint = 'No active trial credits for this workspace';
  end if;

  if v_credits < p_amount then
    raise exception 'INSUFFICIENT_TRIAL_CREDITS'
      using hint = 'Trial credits: ' || v_credits || ', required: ' || p_amount;
  end if;

  update public.trial_credits
    set credits = credits - p_amount
    where workspace_id = p_workspace_id
      and status = 'active';
end;
$$;

create or replace function public.refund_trial_credits(
  p_workspace_id uuid,
  p_amount integer
)
returns void
language plpgsql
security definer
as $$
begin
  update public.trial_credits
    set credits = credits + p_amount
    where workspace_id = p_workspace_id
      and status in ('active', 'locked');
end;
$$;
