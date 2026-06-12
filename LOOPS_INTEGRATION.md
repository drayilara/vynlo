# Loops Integration

Where the Vynlo ↔ [Loops](https://loops.so) email integration lives and how it works.

## What it does

A **5-email activation sequence** (over 14 days) that every new signup enters
automatically, and that a user **exits the moment they buy a paid subscription**.

The integration has two halves:

| Half | Trigger | Owner |
| --- | --- | --- |
| **Enroll on signup** | Row inserted into Supabase `auth.users` | Loops↔Supabase native integration (no app code) |
| **Exit on subscribe** | Polar paid-subscription `order.paid` | App code (this repo) |

The $5 trial and one-off credit packs do **not** exit the sequence — only a paid
subscription does.

## Flow

```
  SIGNUP                                    SUBSCRIBE (paid plan)
  Supabase auth.users INSERT                Polar order.paid (subscription_create)
        │                                         │
        ▼ Loops-hosted webhook                    ▼ src/lib/billing/handler.ts
   Loops creates contact                     handleSubscriptionOrder()
        │ (no Vynlo code)                          │ returns { subscribed: { email, plan } }
        │                                          ▼ src/inngest/functions/process-billing-event.ts
        │                                     emits event 'loops/user.subscribed'
        │                                          ▼ src/inngest/functions/loops-lifecycle.ts
        │                                     markSubscribedInLoops
        │                                          ▼ src/lib/loops/client.ts
        │                                     PUT /v1/contacts/update
        │                                       subscriptionStatus = 'active'
        ▼                                          ▼
  ┌──────────────────────── Loops Workflow ─────────────────────────┐
  │  Trigger: Contact added                                         │
  │  ├─ Email 1  (Immediately)                                      │
  │  ├─ Timer 1d  → [filter: Subscription status ≠ active] Email 2  │
  │  ├─ Timer 2d  → [filter] Email 3   (day 3)                      │
  │  ├─ Timer 4d  → [filter] Email 4   (day 7)                      │
  │  └─ Timer 7d  → [filter] Email 5   (day 14)                     │
  └────────────────────────────────────────────────────────────────┘
   A contact with subscriptionStatus='active' fails the filter and stops.
```

## Where the code is

| Path | Role |
| --- | --- |
| `src/lib/loops/client.ts` | `updateLoopsContact(email, properties)` — thin fetch wrapper around `PUT https://app.loops.so/api/v1/contacts/update`. Throws on non-2xx. |
| `src/inngest/functions/loops-lifecycle.ts` | `markSubscribedInLoops` — Inngest function, trigger `loops/user.subscribed`; sets `subscriptionStatus: 'active'` (+ `plan`). |
| `src/lib/billing/handler.ts:239` | `handleSubscriptionOrder` returns `{ subscribed: { email, plan } }` (only on a real subscription order). |
| `src/inngest/functions/process-billing-event.ts:51` | Emits `loops/user.subscribed` when the billing result has `subscribed`. |
| `src/app/api/inngest/route.ts` | Registers `markSubscribedInLoops` in the Inngest `serve()` functions array. |
| `scripts/sync-supabase-users-to-loops.mjs` | One-time backfill: Supabase auth users → Loops contacts. Re-runnable (`PUT /v1/contacts/update` upserts on email/userId). |

## Inngest event

`loops/user.subscribed` — `data: { email, plan }`. Decoupled on purpose: the Loops
write runs in its own function, so if Loops is down it retries (3×) and fails in
isolation — it can never break billing or block credit-granting.

## Loops dashboard (managed in the Loops UI, not in code)

- **Workflow**: trigger *Contact added* → Email 1 immediately → Timers `1d / 2d / 4d / 7d`
  (cumulative = days 0/1/3/7/14) → an **Audience filter** `Subscription status does not
  equal "active"` gates emails 2–5.
- **Custom properties**:
  - `subscriptionStatus` — set to `active` by the app on subscribe; **unset** for everyone
    else (unset passes the "does not equal active" filter, so new signups keep flowing).
  - `plan` — set alongside `subscriptionStatus` on subscribe (segmentation only).
  - `authProvider`, `signupDate`, `source`, `userId` — set by the backfill script.

## Environment

- `LOOPS_API_KEY` — Bearer token for the Loops API.
  - Local: `.env.development` (gitignored).
  - Production: set in **Vercel** project env.

## Not handled (deferred)

- Credit-pack purchases stopping the sequence.
- Subscription cancel/revoke moving a contact back to a re-engagement state.
- Updating `plan` on plan upgrades (the property may go stale; not used by the exit logic).

## Verify end-to-end

1. Run Next dev (`:3000`) + Inngest dev (`npm run inngest`, `:8288`).
2. Replay/trigger a Polar `order.paid` subscription → confirm `processBillingEvent` emits
   `loops/user.subscribed` and `markSubscribedInLoops` succeeds.
3. `GET https://app.loops.so/api/v1/contacts/find?email=<email>` → `subscriptionStatus: "active"`.
4. Replay the $5 pack / a credit pack → confirm **no** `loops/user.subscribed` event.
5. In Loops, that contact now fails the workflow filter and stops receiving emails 2–5.
