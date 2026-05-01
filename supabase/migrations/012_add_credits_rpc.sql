create or replace function public.add_credits(
  p_workspace_id uuid,
  p_amount integer
)
returns void
language plpgsql
security definer
as $$
begin
  update public.wallets
    set balance = balance + p_amount,
        updated_at = now()
    where workspace_id = p_workspace_id;
end;
$$;
