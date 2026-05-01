create table public.subscriptions (
  id                     uuid primary key default gen_random_uuid(),
  workspace_id           uuid not null references public.workspaces(id) on delete cascade,
  polar_subscription_id  text unique not null,
  polar_product_id       text not null,
  plan                   text not null,
  interval               text not null check (interval in ('monthly', 'yearly')),
  status                 text not null check (status in ('active','canceled','past_due','revoked','archived')),
  current_period_end     timestamptz not null,
  pending_update         jsonb,
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now()
);

alter table public.subscriptions enable row level security;

create policy "Users can view own subscriptions"
  on public.subscriptions for select
  using (
    exists (
      select 1 from public.workspaces w
      where w.id = workspace_id and w.created_by = auth.uid()
    )
  );

create index idx_subscriptions_workspace on public.subscriptions(workspace_id);
create index idx_subscriptions_status on public.subscriptions(workspace_id, status);

create table public.orders (
  id              uuid primary key default gen_random_uuid(),
  workspace_id    uuid not null references public.workspaces(id) on delete cascade,
  polar_order_id  text unique not null,
  product_id      text not null,
  credits         int not null,
  type            text not null check (type in ('pack_purchase','trial_pack')),
  created_at      timestamptz not null default now()
);

alter table public.orders enable row level security;

create policy "Users can view own orders"
  on public.orders for select
  using (
    exists (
      select 1 from public.workspaces w
      where w.id = workspace_id and w.created_by = auth.uid()
    )
  );

create index idx_orders_workspace on public.orders(workspace_id);

create table public.trial_credits (
  workspace_id  uuid primary key references public.workspaces(id) on delete cascade,
  credits       int not null default 50,
  status        text not null default 'active' check (status in ('active','locked','redeemed')),
  expires_at    timestamptz not null,
  redeemed_at   timestamptz,
  created_at    timestamptz not null default now()
);

alter table public.trial_credits enable row level security;

create policy "Users can view own trial credits"
  on public.trial_credits for select
  using (
    exists (
      select 1 from public.workspaces w
      where w.id = workspace_id and w.created_by = auth.uid()
    )
  );

create table public.billing_events (
  id              uuid primary key default gen_random_uuid(),
  polar_event_id  text unique not null,
  event_type      text not null,
  status          text not null default 'pending'
                  check (status in ('pending','processing','processed','failed')),
  payload         jsonb not null,
  error           text,
  created_at      timestamptz not null default now(),
  processed_at    timestamptz
);

alter table public.billing_events enable row level security;
