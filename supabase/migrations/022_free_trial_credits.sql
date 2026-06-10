-- Offer restructure: free starter credits on signup.
-- trial_credits gains a kind ('free' | 'paid'); clocks are removed (expires_at nullable).

ALTER TABLE public.trial_credits
  ADD COLUMN kind text NOT NULL DEFAULT 'paid' CHECK (kind IN ('free', 'paid'));

ALTER TABLE public.trial_credits
  ALTER COLUMN expires_at DROP NOT NULL;

-- Existing active paid trials become unlimited (credits are the only limit now)
UPDATE public.trial_credits
SET expires_at = NULL
WHERE status = 'active';

-- Auto-provision free starter credits on workspace creation (mirrors wallet trigger in 010)
CREATE OR REPLACE FUNCTION public.create_free_trial_for_workspace()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  INSERT INTO public.trial_credits (workspace_id, kind, credits, status, expires_at)
  VALUES (NEW.id, 'free', 20, 'active', NULL)
  ON CONFLICT (workspace_id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_workspace_created_free_trial
  AFTER INSERT ON public.workspaces
  FOR EACH ROW
  EXECUTE FUNCTION public.create_free_trial_for_workspace();
