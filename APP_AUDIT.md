# Vynlo Infrastructure Audit

**Date**: 2026-05-01
**Score**: 5.5 / 10

---

## P0 — Must fix before production

- [ ] **No webhook signature verification** on Replicate, Kie, HeyGen — anyone can POST fake completions, trigger credit capture, or download malicious files into storage (`src/app/api/webhooks/replicate/route.ts`, `kie/route.ts`, `heygen/route.ts`)
- [ ] **Jobs RLS too permissive** — `auth.uid() is not null` lets any authenticated user view any job. Should check workspace ownership (`supabase/migrations/001_jobs_table.sql:49-51`)
- [ ] **POST /api/jobs missing workspace ownership check** — user can submit jobs to any workspace (`src/app/api/jobs/route.ts:22-28`)
- [ ] **Order idempotency race** — billing handler checks then inserts non-atomically. Polar webhook retry can double-grant credits (`src/lib/billing/handler.ts:160-228`)
- [ ] **Uploads table missing RLS entirely** — any user can query any other user's upload metadata (`supabase/migrations/002_uploads.sql`)

## P1 — Fix within first week

- [ ] **Credit leak when persistResults() fails** — job marked `succeeded` but credits stuck in `reserved` until 5-min sweep (`src/app/api/webhooks/replicate/route.ts:68-74`)
- [ ] **Webhook idempotency race** — concurrent webhook fires both call persistResults + captureJobCredits, causing double storage uploads (`src/app/api/webhooks/replicate/route.ts:40-57`)
- [ ] **No security headers** — missing CSP, X-Frame-Options, X-Content-Type-Options (`next.config.ts`)
- [ ] **Billing events RLS** — enabled but no policies created. All billing events readable by any authenticated user (`supabase/migrations/011_billing_tables.sql:84-85`)
- [ ] **Dispatch errors permanently fail jobs** — vendor outage marks all jobs as failed instead of retrying. Should classify dispatch errors as retriable vs permanent (`src/lib/job-engine/engine.ts:133-163`)

## P2 — Fix within first month

- [ ] **No API rate limiting** — all endpoints accept unlimited concurrent requests
- [ ] **No centralized env validation at startup** — missing vars cause runtime crashes instead of boot failure
- [ ] **Weak input validation** — no UUID checks on dynamic params, no length limits on string fields (`src/app/api/projects/[projectId]/route.ts:20-24`, `src/app/api/projects/route.ts:96-98`)
- [ ] **Error messages expose DB internals** — raw Supabase error messages returned to clients (`src/app/api/projects/[projectId]/route.ts:122`)
- [ ] **N+1 query pattern in projects listing** — fetches all rows then groups in JS. Should use DB-side aggregation (`src/app/api/projects/route.ts:35-64`)
- [ ] **Missing foreign key** on `projects.workspace_id` — no `REFERENCES workspaces(id)` constraint (`supabase/migrations/008_projects.sql:7`)
- [ ] **Trial credits RLS incomplete** — SELECT only, no UPDATE/DELETE policy (`supabase/migrations/011_billing_tables.sql:63-70`)

## Scores by Area

| Area | Score | Notes |
|------|-------|-------|
| Auth & Middleware | 7/10 | Flow is solid, but RLS policies undercut it |
| Billing Engine | 6/10 | Good design, race conditions in idempotency |
| Job Engine | 7/10 | Clean after Inngest migration, dispatch error handling needs work |
| Webhooks | 3/10 | No signature verification, no idempotency claims |
| Database/RLS | 4/10 | Permissive policies, missing RLS on some tables |
| API Security | 4/10 | Auth present, no rate limiting, no input validation, no security headers |
| Frontend/React | 7/10 | Clean state management, Realtime integration solid |
| Infra/DevOps | 6/10 | Inngest well-structured, no env validation |
