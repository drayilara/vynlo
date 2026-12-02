# Vynlo

> AI creative studio for ecom operators — generate product images, UGC videos, and ad formats at scale, without agencies or creators.

**Live:** [vynlo.ai](https://vynlo.ai) · **Status:** Live in production

![Vynlo](.github/vynlo-hero.png)

Vynlo turns a prompt and a product image into finished ad creatives. Each generation runs as an asynchronous job against one of several AI providers (Replicate, HeyGen, Kie, ElevenLabs), metered against a credit wallet, with status streamed back to the studio UI in real time. The interesting part isn't the UI — it's the job engine that makes multi-minute, multi-vendor AI generation reliable and billable.

## Why these choices

| Choice | Why for this use case | Alternative considered |
|--------|----------------------|------------------------|
| **Inngest** for job orchestration | Generations take seconds to minutes and must survive deploys and restarts. Inngest gives durable, checkpointed steps, automatic retries, per-vendor backoff, and scheduled sweeps — without operating a worker fleet. | Raw cron / BullMQ + Redis — more infra to run and no durable step replay. |
| **Postgres (Supabase) as the job queue + source of truth** | Jobs, credits, billing, and auth live in one store. A single `UPDATE ... WHERE status='queued' AND dispatched_at IS NULL` claims a job atomically, so it's never dispatched twice. Partial indexes keep queue scans cheap. | A dedicated queue (SQS/Redis) — a second system to operate, no SQL/RLS, weaker consistency against the billing tables. |
| **Supabase Realtime** on the `jobs` table | When a vendor webhook marks a job `succeeded`, the result appears in the UI instantly — no client polling. | Interval polling — more load, more code, laggier UX. |
| **DB-backed sliding-window rate limiter** | Each vendor has a different RPM ceiling. Counting recent `dispatched_at` rows per vendor reuses an index that already exists. | A separate Redis token bucket — extra infrastructure for a question the DB already answers. |
| **Credit reserve → capture / refund** | Credits are reserved before dispatch and refunded automatically if the vendor call fails, so a user is never charged for a failed generation. | Charge-on-success — opens race conditions and double-spend windows. |
| **Polar** for billing | Merchant-of-record handles tax/VAT and subscriptions; its webhooks feed credit top-ups through the same Inngest pipeline. | Stripe directly — would mean owning tax / MoR compliance. |

## Architecture

```mermaid
flowchart LR
  UI[Studio UI] -->|POST /api/jobs| API[API route<br/>auth + validate]
  API --> ENG[job-engine.createJob]
  ENG -->|billing gate + reserve credits| DB[(Supabase Postgres<br/>jobs / credits)]
  ENG -->|jobs/dispatch.requested| INN[Inngest]
  INN --> DISP[dispatch-job<br/>claim · rate-limit · backoff]
  DISP -->|atomic claim via dispatched_at| DB
  DISP -->|create prediction| VEND[Replicate · HeyGen<br/>Kie · ElevenLabs]
  VEND -->|webhook on completion| WH[api/webhooks/vendor]
  WH -->|status=succeeded + result_urls| DB
  DB -->|Supabase Realtime| UI
  SWEEP[Inngest cron<br/>cleanup-sweep] -.->|re-dispatch stuck jobs| DB
```

## How a generation flows

1. **Create** — `POST /api/jobs` authenticates the user, then `createJob` runs the billing gate (active access + model entitlement + sufficient credits), inserts the job as `queued`, and reserves credits.
2. **Enqueue** — a `jobs/dispatch.requested` event is sent to Inngest. If that send fails, the request still succeeds: a cleanup sweep re-dispatches stuck `queued` jobs within ~5 minutes.
3. **Dispatch** — the Inngest function atomically claims the job (`dispatched_at`), checks the vendor's rate window, and calls the provider. On a rate limit it sleeps for the vendor's backoff window and retries (up to 5 attempts); on a vendor error it marks the job `failed` and refunds credits.
4. **Complete** — the vendor calls back to a signed webhook, which writes `succeeded` + result URLs to Postgres.
5. **Reflect** — Supabase Realtime pushes the status change straight to the studio UI.

## Tech stack

- **App:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4
- **Data & auth:** Supabase — Postgres, Auth, Realtime, Storage (23 SQL migrations in `supabase/migrations`)
- **Async jobs:** Inngest durable functions + a Postgres-backed job queue (`src/lib/job-engine`)
- **AI providers:** Replicate, HeyGen, Kie, ElevenLabs; Vercel AI SDK (OpenAI / Anthropic) for prompt and script generation
- **Billing:** Polar (merchant of record)
- **UI:** Radix / Base UI, Framer Motion, dnd-kit, Zustand, SWR

## Running locally

Requires Node 20+, a Supabase project, an Inngest account, and provider API keys.

```bash
npm install

# apply the SQL migrations in supabase/migrations to your Supabase project
# (Supabase CLI or dashboard)

npm run dev          # Next.js app on :3000
npm run inngest      # Inngest dev server (job processing)
```

Environment variables (see the code for the complete list):

```
# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
SUPABASE_SERVICE_ROLE_KEY=

# AI providers
REPLICATE_API_TOKEN=
REPLICATE_WEBHOOK_SIGNING_KEY=
HEYGEN_API_KEY=
KIE_API_KEY=
KIE_WEBHOOK_HMAC_KEY=
ELEVENLABS_API_KEY=
# OPENAI_API_KEY / ANTHROPIC_API_KEY  (read by the AI SDK)

# Billing & app
POLAR_ACCESS_TOKEN=
POLAR_WEBHOOK_SECRET=
NEXT_PUBLIC_APP_URL=
WEBHOOK_BASE_URL=
```

## Notes on correctness

There is no unit-test suite yet; correctness rests on TypeScript, Zod validation at the API boundary, and the job engine's design — atomic job claims, idempotent Inngest events (`id: dispatch-${jobId}`), and signed vendor webhooks. The cleanup sweep is the safety net for anything that slips through.

## Contact

Sodiq Ayilara — [ayilarasodiq1@gmail.com](mailto:ayilarasodiq1@gmail.com) · [LinkedIn](https://linkedin.com/in/sodiq-ayilara-76b25b156)
