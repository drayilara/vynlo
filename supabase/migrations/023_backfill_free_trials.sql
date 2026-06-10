-- Offer restructure backfill: grant free starter credits to pre-existing
-- workspaces that never had a trial or live subscription, so old signups
-- enter the app under the new funnel.
-- Idempotent (ON CONFLICT DO NOTHING). Applied 2026-06-10 via service script.

INSERT INTO public.trial_credits (workspace_id, kind, credits, status, expires_at)
SELECT w.id, 'free', 20, 'active', NULL
FROM public.workspaces w
WHERE NOT EXISTS (
  SELECT 1 FROM public.trial_credits t WHERE t.workspace_id = w.id
)
AND NOT EXISTS (
  SELECT 1 FROM public.subscriptions s
  WHERE s.workspace_id = w.id AND s.status <> 'archived'
)
ON CONFLICT (workspace_id) DO NOTHING;
