# Production Checklist

Everything to knock off before deploying Vynlo to production.

---

## Environment Variables (Vercel)

- [ ] `NEXT_PUBLIC_SUPABASE_URL` — production Supabase project URL
- [ ] `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` — production anon key
- [ ] `SUPABASE_SERVICE_ROLE_KEY` — production service role key
- [ ] `NEXT_PUBLIC_APP_URL` — production domain (e.g. `https://app.vynlo.com`)
- [ ] `WEBHOOK_BASE_URL` — production domain (used for vendor callback URLs)
- [ ] `POLAR_ACCESS_TOKEN` — production token from Polar dashboard
- [ ] `POLAR_WEBHOOK_SECRET` — from production Polar webhook config
- [ ] `INNGEST_SIGNING_KEY` — from Inngest dashboard
- [ ] `INNGEST_EVENT_KEY` — from Inngest dashboard
- [ ] `REPLICATE_API_TOKEN` — production Replicate token
- [ ] `REPLICATE_WEBHOOK_SIGNING_KEY` — from `GET /v1/webhooks/default/secret` using production token
- [ ] `KIE_API_KEY` — production Kie key
- [ ] `KIE_WEBHOOK_HMAC_KEY` — from Kie settings page (production)
- [ ] `HEYGEN_API_KEY` — production HeyGen key
- [ ] `ELEVENLABS_API_KEY` — production ElevenLabs key
- [ ] `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` — production OAuth credentials
- [ ] Do **NOT** set `INNGEST_DEV=1`

## Polar

- [x] Create production webhook at `https://vynlo.ai/api/webhooks/polar`
- [x] Enable events: `subscription.created`, `subscription.active`, `subscription.updated`, `subscription.canceled`, `subscription.uncanceled`, `subscription.revoked`, `order.paid`
- [x] Verify product IDs in `src/lib/billing/config.ts` → `PLAN_MAP_PRODUCTION` and `PACK_MAP_PRODUCTION` match Polar dashboard
- [x] Verify trial pack product ID (`9968128e...`) exists with `trial: true`
- [ ] Complete Polar organization registration (KYC, payout details, tax info) to enable live payments

## Inngest

- [ ] Create app at [app.inngest.com](https://app.inngest.com)
- [ ] After first deploy, sync app URL (`/api/inngest`) in Inngest dashboard
- [ ] Confirm all 5 functions register:
  - `process-billing-event` (event: `billing/polar.webhook`)
  - `lock-expired-trial` (event: `billing/trial.lock-scheduled`)
  - `sweep-expired-trials` (cron: `0 */6 * * *`)
  - `dispatch-job` (event: `jobs/dispatch.requested`)
  - `job-cleanup-sweep` (cron: `*/5 * * * *`)

## Supabase

- [ ] Run all migrations on production DB (001 through 015)
- [ ] Verify RPC functions exist: `reserve_credits`, `capture_credits`, `release_credits`, `add_credits`, `decrement_trial_credits`, `refund_trial_credits`
- [ ] Verify Realtime is enabled on `jobs` table (`015_jobs_realtime.sql`)
- [ ] Verify storage buckets exist: `results`, `uploads`

## Vendor Webhooks

- [ ] **Replicate** — webhook URLs are set per-prediction (automatic via `dispatch.ts`). Signing key must match the production API token's org
- [ ] **Kie** — webhook URLs are set per-job via `callBackUrl` (automatic). Enable HMAC verification on [Kie settings page](https://kie.ai/settings) and set the production key
- [ ] **HeyGen** — register production webhook URL at HeyGen dashboard (`https://yourdomain.com/api/webhooks/heygen`). Webhook signature verification not yet implemented — add when HeyGen provides a secret

## Security (P0 audit items)

- [ ] Fix jobs RLS — restrict SELECT to workspace owner, not just `auth.uid() is not null`
- [ ] Fix POST /api/jobs — add workspace ownership check
- [ ] Fix order idempotency — use `INSERT ... ON CONFLICT DO NOTHING` instead of check-then-insert
- [ ] Add RLS to `uploads` table
- [ ] Add RLS policies to `billing_events` table

## Vercel

- [ ] `vercel.json` is empty (no crons) — all scheduled work is on Inngest
- [ ] Confirm build succeeds: `npm run build`
- [ ] Set up production domain and SSL

## Post-Deploy Verification

- [ ] Fire test webhook from Polar dashboard → confirm Inngest processes it
- [ ] Create a trial via activation page → confirm `lock-expired-trial` appears as sleeping in Inngest
- [ ] Submit a test job → confirm `dispatch-job` runs in Inngest, vendor webhook completes it
- [ ] Verify `sweep-expired-trials` and `job-cleanup-sweep` crons are scheduled in Inngest dashboard
- [ ] Complete a real subscription checkout end-to-end
- [ ] Buy a credit pack → confirm credits added to wallet
- [ ] Test webhook rejection: `curl -X POST https://yourdomain.com/api/webhooks/replicate -d '{}'` → should return 401

## Money
- Add money to open ai and anthropic platforms
