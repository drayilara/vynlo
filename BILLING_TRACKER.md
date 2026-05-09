# Billing Infrastructure Tracker

## Polar Product IDs

### Subscriptions
| Product | Polar ID | Interval | Credits |
|---------|----------|----------|---------|
| Starter Monthly ($25/mo) | `adf8ccf5-f967-4067-b21f-80b4e5ab4c77` | monthly | 200 |
| Starter Annual ($240/yr) | `290f7bab-e9ec-4cf4-98c1-84714b126fe9` | yearly | 3,000 |
| Creator Monthly ($45/mo) | `4dee2c1d-ffe5-4083-9ca2-26050bf222d0` | monthly | 360 |
| Creator Annual ($432/yr) | `0a9ab8da-46fb-4f92-8173-a83d927b75c9` | yearly | 5,400 |
| Brand Monthly ($100/mo) | `35dcfa83-e7bb-43ec-9b86-bddd9669961e` | monthly | 800 |
| Brand Annual ($960/yr) | `c87185a0-fca7-435f-a53f-8f9ce7529592` | yearly | 12,000 |
| Agency Monthly ($299/mo) | `a48221a0-85d9-4774-bc90-8bbdfe935090` | monthly | 2,400 |
| Agency Annual ($2,870/yr) | `4e3606f8-8854-45f1-bb6b-e8f54856033c` | yearly | 35,880 |

### Credit Packs
| Pack | Polar ID | Credits | Price |
|------|----------|---------|-------|
| Starter Pack | `14ea16b7-154c-4538-b76c-b2eabb879e58` | 100 | $12 |
| Creator Pack | `6c98246e-1860-439c-967c-b07840a1a8f1` | 180 | $21 |
| Brand Pack | `86fcc15d-3371-441a-b3d0-e096ab40c1c0` | 400 | $44 |
| Agency Pack | `d7719398-97b0-42b3-af53-51367cee1075` | 1,200 | $132 |
| Mega Pack | `90ec171a-8904-440b-96cd-5d90d7ba8f92` | 2,400 | $252 |
| Trial Pack | `9968128e-82bc-407a-b87a-07cdd9f88cbe` | 50 | $5 |

---

## Key Decisions

- **Upgrade/downgrade detection:** Compare incoming `productId` against stored sub row in our DB (Polar has no `previous_attributes`)
- **Workspace mapping:** `externalCustomerId` at checkout → `customer.externalId` on webhook events (camelCase — see Polar payload fix below)
- **Webhook verification:** Use `@polar-sh/nextjs` `Webhooks` helper (built-in signature verification)
- **Credit provisioning:** `order.paid` is the SOLE credit-granting event (see architecture fix below). `subscription.active` only updates status.
- **Plan change billing:** `order.paid` with `billingReason: "subscription_update"` signals plan change invoices
- **Code location:** All billing code in `src/lib/billing/` — single module, zero scatter
- **Sandbox/production IDs:** `config.ts` conditionally uses sandbox or production Polar product IDs based on `NODE_ENV`
- **Checkout return flow:** Dedicated `/checkout-success` page (not `?paid=true` on home — URL params unreliable with Next.js App Router hydration)

---

## Build Stages

### Stage 1 — Foundation (DB + types + config + queries)
- [x] Supabase migration: `subscriptions`, `orders`, `trial_credits`, `billing_events` tables + RLS
- [x] `src/lib/billing/types.ts` — all billing TypeScript types
- [x] `src/lib/billing/config.ts` — PLAN_MAP, PACK_MAP with real Polar product IDs
- [x] `src/lib/billing/queries.ts` — getActiveSub, getBillingState, getEffectiveBalance
- [ ] **USER ACTION:** Apply migration via `npx supabase db push` or Supabase dashboard SQL editor

### Stage 2 — Inngest wiring
- [x] `src/lib/inngest.ts` — Inngest client with typed `billing/polar.webhook` event
- [x] `src/app/api/inngest/route.ts` — serve endpoint (GET/POST/PUT)
- [x] `src/inngest/functions/process-billing-event.ts` — step-based runner (handler stub, wired in Stage 4)

### Stage 3 — Webhook ingestion
- [x] `src/app/api/webhooks/polar/route.ts` — `onPayload` handler, deterministic event ID, upsert + Inngest dispatch
- [x] Uses `@polar-sh/nextjs` Webhooks helper (signature verification built in)
- **Decision:** Event ID = `${type}:${data.id}:${data.modified_at}` — unique per state change, deduplicates Polar retries

### Stage 4 — Event handler
- [x] `src/lib/billing/handler.ts` — handleEvent switch for all 7 events
  - [x] subscription.created — archive revoked, upsert row, no credits
  - [x] subscription.active — grant credits via `add_credits` RPC, redeem trial
  - [x] subscription.updated — compare stored `polar_product_id`, upgrade grants credits
  - [x] subscription.canceled — status update only
  - [x] subscription.uncanceled — flip back to active
  - [x] subscription.revoked — cut access, credits untouched
  - [x] order.paid — trial pack or credit pack fulfillment, error flagging via `polarEventId`
- [x] `supabase/migrations/012_add_credits_rpc.sql` — `add_credits(workspace_id, amount)` RPC
- [x] Wired into `process-billing-event.ts` (handler stub replaced)
- [ ] **USER ACTION:** Apply migration 012 via Supabase dashboard or CLI

### Stage 5 — Generation gate + trial billing path
- [x] `supabase/migrations/013_trial_billing.sql` — `billing_mode` column + `decrement_trial_credits` + `refund_trial_credits` RPCs
- [x] `src/lib/billing/gate.ts` — `canGenerate()`, `hasBillingAccess()`, `getBillingMode()`
- [x] `src/lib/job-engine/engine.ts` — billing gate before job creation, routes to wallet reserve or trial deduct
- [x] `src/lib/job-engine/billing.ts` — `captureJobCredits()` skips trial (already captured), `releaseJobCredits()` refunds trial credits
- [x] `src/lib/job-engine/types.ts` — added `billing_mode` to `JobRow`
- **Decision:** Trial per-second jobs use input duration, no recalc on result. Refund covers active + locked trials.
- [ ] **USER ACTION:** Apply migrations 011, 012, 013 via Supabase dashboard or CLI

### Stage 6 — Trial lock cron
- [x] `src/app/api/cron/lock-trials/route.ts` — CRON_SECRET auth, locks expired active trials
- [x] `vercel.json` — added `*/30 * * * *` cron entry

### Stage 7 — Billing API routes
- [x] `src/lib/billing/polar.ts` — Polar SDK client (sandbox/production via NODE_ENV)
- [x] `GET /api/billing/state` — returns BillingState + effective balance
- [x] `POST /api/billing/checkout` — creates Polar checkout with externalCustomerId, returns URL
- [x] `POST /api/billing/cancel` — cancel at period end via subscriptions.update
- [x] `POST /api/billing/uncancel` — reactivate pending cancellation
- [x] `POST /api/billing/change-plan` — same-interval upgrade (invoice) / downgrade (next_period)
- [x] `POST /api/billing/portal` — Polar customer portal URL (payment method, invoices)
- **Env vars:** `POLAR_ACCESS_TOKEN`, `POLAR_WEBHOOK_SECRET`, `NEXT_PUBLIC_APP_URL`

### Stage 8 — Frontend data layer + shared components
- [x] `src/lib/billing/plans.ts` — display-friendly PLANS/PACKS arrays, findSmallestCoveringPack(), getProductIdForPlan()
- [x] `src/lib/billing/use-billing-state.ts` — SWR hook wrapping GET /api/billing/state
- [x] `src/app/(app)/studio/_components/billing/IntervalToggle.tsx` — monthly/yearly toggle (wraps PillToggle)
- [x] `src/app/(app)/studio/_components/billing/PlanGrid.tsx` — 4-plan card grid
- [x] `src/app/(app)/studio/_components/billing/PackGrid.tsx` — credit pack card grid with shortfall pre-selection
- [x] CSS additions in `shell.css` — plan-grid, pack-grid, plan-card, pack-card, billing-banner, activate-page

### Stage 9 — /activate page
- [x] `src/app/(onboarding)/workspace/[workspaceId]/activate/page.tsx` — standalone marketing page (plans + FAQ + support)
- [x] Separate `(onboarding)` route group with minimal layout (no StudioShell)
- [x] Redirect to /home when billing state is NOT 'none'
- [x] Trial pack section with $5 CTA, FAQ accordion, live support placeholder

### Stage 10 — Billing modals
- [x] `ActivationPendingModal` — polls /api/billing/state every 3s after Polar checkout return, 2min timeout
- [x] `BuyCreditsModal` — credit pack purchase, shortfall pre-selection
- [x] `PlanSelectionModal` — resubscribe (revoked) / trial_ended (locked) contexts
- [x] ~~`ManagePlanModal` — removed, replaced by Polar portal~~
- [x] `src/lib/billing/use-billing-modal.ts` — state machine hook with checkAndGenerate()

### Stage 11 — Integration
- [x] Wire `checkAndGenerate()` into `studio/page.tsx` handleGenerate flow
- [x] Checkout return → dedicated `/checkout-success` page (replaced `?paid=true` URL param approach)
- [x] ~~Credits pill~~ → replaced with "Buy Credits" button in TopBar (no balance shown, reduces credit anxiety)
- [x] Credit balance moved to account menu in SectionNav
- [x] Settings page created with "Manage Plan" → Polar portal
- [x] Settings wired into SectionNav account menu + StudioShell routing

### Stage 12 — Backend integration testing
- [x] All 26 backend tests passed (see BILLING_TESTS.md)
- [x] 8 bugs found and fixed during testing
- [x] Test scripts in `scripts/` for future regression testing

### Stage 13 — Frontend E2E testing
- [x] All 19 frontend E2E tests passed (tests 1-19 in E2E table above)
- [x] Upgrade/downgrade proration tested with real Polar sandbox subscriptions
- [x] Cross-interval plan changes verified (monthly↔yearly)
- [x] Trial pack purchase flow verified end-to-end
- [x] Credit pack purchase flow verified end-to-end

### Stage 14 — Architecture improvements (Apr 30 2026)
- [x] Removed ManagePlanModal + /api/billing/change-plan (replaced by Polar portal)
- [x] Removed billing test harness page
- [x] Prorated upgrade credits: `Math.round(planCredits * totalAmount / fullPlanPrice)`
- [x] Downgrade credits: 0 (totalAmount negative → Polar customer balance credit)
- [x] AssetModal: replaced hardcoded credits/model with real job data
- [x] Model display names: `getModelDisplayName()` helper (heygen → Vynlo 1.0)
- [x] handleGenerate: total cost gate (`cost * numGenerations`, not per-job)
- [x] activate page: fixed router.replace during render (moved to useEffect)
- [x] Effective balance: switched from useWallet to useBillingState (includes trial credits)
- [x] Buy Credits button: only visible for active/canceled/past_due (hidden for trial/revoked/none)
- [x] BuyCreditsModal: contextual banners for past_due (fix payment + portal link) and canceled (sub end date warning)
- [x] BuyCreditsModal: scrollable body + fixed footer for small screens

---

## TODO — Remaining work

### Stage 15 — Modal copy & polish pass
- [ ] Review and finalize copy in BuyCreditsModal, PlanSelectionModal, ActivationPendingModal
- [ ] Edge case handling and visual polish

### Stage 16 — /activate page improvements
- [ ] Show credit amounts in plan cards
- [ ] Add feature comparison or key details to billing cards
- [ ] Review trial pack section copy and layout

### Stage 17 — Full settings page
- [ ] Current plan card (plan name, interval, renewal date, credit balance)
- [ ] Cancel subscription with inline confirmation
- [ ] Reactivate (for canceled subs, calls POST /api/billing/uncancel)
- [ ] Past-due banner with "Update payment method" → Polar portal
- [ ] Revoked state with "Resubscribe" CTA → PlanSelectionModal
- [ ] "Manage billing" → Polar portal (payment methods + invoices)
- [ ] Credit balance + "Buy credits" button → BuyCreditsModal

### Stage 18 — Pricing comparison page
- [ ] Feature comparison table across plans
- [ ] Accessible before plan changes (linked from settings + /activate)

### Stage 19 — Production readiness
- [ ] Set up Inngest for production
- [ ] Configure production Polar webhook URL
- [ ] Verify production Polar product IDs match PLAN_MAP/PACK_MAP
- [ ] Set Polar org-level proration to "Invoice Immediately" in production
- [ ] Set POLAR_ACCESS_TOKEN, POLAR_WEBHOOK_SECRET, CRON_SECRET in production env
- [ ] Verify Vercel cron for lock-trials runs correctly
- [ ] Smoke test: fresh signup → activate → checkout → credits → generate

---

## UX Decisions (Apr 30 2026)

### Modal vs settings page split
Industry standard (Vercel, Linear, Figma, Midjourney) is a **dual-location approach**:
- **Modals** — lightweight, focused on a single decision (pick a plan, buy credits). Triggered from within the app when the user needs to act.
- **Settings/billing page** — full dashboard with current plan, payment method, invoices, usage, cancel/reactivate, feature comparison.

We follow this split:

| Action | Surface | Why |
|--------|---------|-----|
| First-time activation | `/activate` page (standalone) | Full onboarding with FAQ, not a modal |
| Upgrade/downgrade | `ManagePlanModal` | Quick decision, directional CTAs |
| Buy credit packs | `BuyCreditsModal` | Quick decision, shortfall pre-selection |
| Resubscribe (revoked/trial ended) | `PlanSelectionModal` | Plan picker with interval toggle |
| Post-checkout polling | `ActivationPendingModal` | Auto-dismiss after webhook resolves |
| Cancel subscription | Settings page | Destructive, needs confirmation + context |
| Reactivate (after cancel) | Settings page | Recovery action, not urgent |
| Update payment method | Settings page (→ Polar portal) | External portal, not a modal |
| View invoices | Settings page (→ Polar portal) | External portal |
| Past-due recovery | Settings page | Banner + portal link to update payment |
| Switch billing interval | Settings page | Cancel + resubscribe flow |

### Plan changes via Polar portal (ManagePlanModal removed)
- All plan changes (upgrade, downgrade, cross-interval) handled by Polar customer portal
- Portal shows exact prorated amounts, handles payment confirmation, card failures
- Our handler prorates credits based on `order.paid` totalAmount — no full-grant on upgrade
- Polar org setting: "Invoice Immediately" — changes take effect instantly

### Interval toggle
All billing surfaces (modals, /activate, future settings page) use the same custom toggle component (`activate__toggle` CSS class) — not the PillToggle used elsewhere in the studio. This keeps billing UI visually consistent and distinct from tool controls.

### Settings page scope (future, not yet built)
The settings page at `/workspace/[workspaceId]/settings` or `/workspace/[workspaceId]/billing` will contain:
- **Current plan card** — plan name, interval, next renewal date, credit balance
- **Plan actions** — "Change plan" button (opens ManagePlanModal), "Cancel subscription" with inline confirm
- **Reactivate** — shown when sub is canceled, calls `POST /api/billing/uncancel`
- **Past-due banner** — amber warning + "Update payment method" button → Polar portal
- **Revoked state** — "Resubscribe" CTA → opens PlanSelectionModal
- **Payment method** — "Manage billing" → Polar portal (payment methods + invoices)
- **Credit balance** — current balance + "Buy credits" button → opens BuyCreditsModal
- **Usage history** — credits consumed over time (future, not in initial build)
- **Existing API routes** used: GET /api/billing/state, POST /api/billing/cancel, POST /api/billing/uncancel, POST /api/billing/portal

---

## Bugs Found & Fixed (Apr 30 2026 — frontend E2E testing)

### Polar webhook camelCase mismatch (CRITICAL)
`@polar-sh/nextjs` Webhooks helper deserializes payloads to **camelCase** before passing to `onPayload`. Our handler, types, and webhook route used **snake_case** field names. Every event was silently skipped.
- **Fix:** Updated all types in `types.ts` to camelCase (`externalId`, `productId`, `currentPeriodEnd`, `billingReason`, etc.). Updated handler and webhook route to match.

### order.paid as sole credit-granting event (CRITICAL — architecture change)
Original design: `subscription.active` grants credits. Problem: subscription events may arrive with `customer.externalId: null` (race with Polar customer linking). `order.paid` always has `externalId` set.
- **Fix:** Restructured handler so `order.paid` is the ONLY event that grants credits:
  - `billingReason: 'subscription_create'` → initial credits + trial redemption
  - `billingReason: 'subscription_cycle'` → renewal credits (previously unhandled!)
  - `billingReason: 'subscription_update'` → upgrade credits
  - `subscription.active` / `subscription.updated` → row updates only, NO credits
  - `subscription.canceled/uncanceled/revoked` → status updates, no workspaceId needed

### Renewal credits never granted (CRITICAL)
`subscription.active` only fires on initial activation, not renewals. `order.paid` with `billingReason: 'subscription_cycle'` was being skipped. Plan credits were never granted on renewal.
- **Fix:** Added `handleRenewalOrder()` in handler for `subscription_cycle` billing reason.

### Idempotency guard ordering (MEDIUM)
Order record was inserted BEFORE granting credits. If `add_credits` failed, retry found existing order → skipped → credits never granted.
- **Fix:** Grant credits FIRST, insert order record LAST.

### Checkout API error handling (MEDIUM)
Polar SDK errors returned empty 500 response. Client crashed parsing empty JSON.
- **Fix:** Server wraps Polar calls in try/catch → returns `{ error }` with 502. Client checks `res.ok` before parsing, shows toast on error.

### Webhook event filtering (LOW)
Webhook route was forwarding all Polar events (checkout.created, organization.updated, etc.) to Inngest. Handler crashed on events without `customer` field.
- **Fix:** Webhook route filters to only 7 handled event types. Handler uses optional chaining + graceful skip for missing externalId.

### useCallback dependency issue (LOW)
`billing` (entire hook object) used as dependency in `useCallback`/`useEffect` — caused infinite re-render on home page, defeated memoization on studio page.
- **Fix:** Destructure stable refs (`checkAndGenerate`, `openActivationPending`) for deps instead of whole object.

### useWorkspace outside WorkspaceProvider (LOW)
`BuyCreditsModal` and `PlanSelectionModal` called `useWorkspace()` but rendered inside `StudioShell` which sits above `WorkspaceProvider`.
- **Fix:** Changed to accept `workspaceId` as prop.

## E2E Testing Progress (Apr 30 2026)

Tests use `node scripts/reset-billing.mjs <state>` to simulate states. Script defaults to workspace `f7a8e8c0-17c0-4b17-884c-419cc53c9ae0`.

| # | Test | Status | Notes |
|---|------|--------|-------|
| 1 | Fresh user → /activate | PASS | New signup redirects to /activate correctly |
| 2 | /activate page functionality | PASS | Toggle, plan cards, trial section, FAQ, scroll all work |
| 3 | Checkout flow → Polar | PASS | API fires correct payload, redirects to Polar sandbox |
| 4 | Checkout return → /checkout-success | PASS | Spinner shows, polls, resolves to green check, redirects to /home |
| 5 | Credits granted after checkout | PASS | 200 credits (Starter Monthly) appear in wallet |
| 6 | Active user can generate | PASS | Job created, credits deducted, no modal |
| 7 | Buy Credits button → BuyCreditsModal | PASS | Modal opens with balance, pack grid works |
| 8 | /activate redirects active users | PASS | Immediately redirects to /home |
| 9 | Low credits → BuyCreditsModal on generate | PASS | Shortfall shown, total cost (qty × per-job) checked correctly |
| 10 | Revoked → PlanSelectionModal | PASS | Resubscribe context, plan grid with interval toggle |
| 11 | Trial locked → PlanSelectionModal | PASS | Trial ended context, locked credits banner |
| 12 | Trial active → generate works | PASS | billing_mode=trial, trial credits deducted |
| 13 | Manage Plan via settings → Polar portal | PASS | Portal opens, upgrade/downgrade works |
| 14 | Upgrade proration (Starter→Creator Monthly) | PASS | Prorated credits granted (191/360), wallet correct |
| 15 | Downgrade proration (Creator→Starter Monthly) | PASS | 0 credits, wallet unchanged, Polar balance credit |
| 16 | Cross-interval upgrade (Monthly→Yearly) | PASS | Prorated credits granted (3226/3000), interval updated |
| 17 | Cross-interval downgrade (Yearly→Monthly) | PASS | 0 credits, wallet unchanged |
| 18 | Trial pack purchase (fresh user) | PASS | trial_credits row created, 50 credits, 48h expiry |
| 19 | Credit pack purchase (active sub) | PASS | Wallet balance increased by pack credits |

## Notes & Issues
- Plan changes happen via Polar customer portal (ManagePlanModal removed — portal handles proration UI, payment confirmation, and card failures)
- Portal used for: plan changes, payment method updates, invoices
- Polar org-level proration: set to "Invoice Immediately" — charges/credits happen instantly on plan change
- Cross-interval changes: handled by Polar portal directly (no restriction)
- Upgrade credits: prorated based on `totalAmount / fullPlanPrice * planCredits`
- Downgrade credits: 0 (totalAmount is negative/zero, Polar issues customer balance credit)
- Overlap guard only checks `active` subs (not `canceled`) to avoid blocking cross-interval switches
- No artificial delay on Inngest processing — events process as fast as possible (~1-2s). Checkout-success page polls every 3s.
- Buy Credits button only visible for subscription users (active/canceled/past_due), hidden for trial/revoked/none
- Credit balance moved from TopBar to account menu (reduces credit anxiety)
- Effective balance includes wallet + active trial credits (useBillingState, not useWallet)

## File inventory
```
src/lib/billing/
├── types.ts              — all billing types + Polar event shapes (camelCase)
├── config.ts             — PLAN_MAP, PACK_MAP, PLAN_PRICES (sandbox + production IDs via NODE_ENV)
├── plans.ts              — display-friendly PLANS/PACKS arrays, findSmallestCoveringPack()
├── queries.ts            — getActiveSub, getBillingState, getEffectiveBalance
├── gate.ts               — canGenerate, hasBillingAccess, getBillingMode
├── handler.ts            — handleEvent: order.paid = sole credit granter (with proration), sub events = row updates
├── polar.ts              — Polar SDK client (sandbox/production)
├── use-billing-state.ts  — SWR hook for billing state + balance
├── use-billing-modal.ts  — state machine hook with checkAndGenerate()

src/lib/inngest.ts    — Inngest client
src/inngest/functions/process-billing-event.ts — step-based Inngest runner

src/app/api/billing/
├── state/route.ts        — GET billing state + balance
├── checkout/route.ts     — POST create Polar checkout (successUrl → /checkout-success)
├── cancel/route.ts       — POST cancel at period end
├── uncancel/route.ts     — POST reactivate cancellation
└── portal/route.ts       — POST Polar portal URL (plan changes, payment, invoices)

src/app/api/webhooks/polar/route.ts  — Polar webhook ingestion (filters 7 event types, camelCase)
src/app/api/inngest/route.ts         — Inngest serve endpoint
src/app/api/cron/lock-trials/route.ts — trial lock cron
src/app/api/auth/callback/route.ts   — new users redirect to /activate

src/app/(onboarding)/
├── layout.tsx                                      — AuthProvider only, no StudioShell
├── (onboarding).css                                — standalone page styles
└── workspace/[workspaceId]/
    ├── layout.tsx                                  — WorkspaceProvider
    ├── activate/page.tsx                           — first-time plan selection + FAQ + support
    └── checkout-success/page.tsx                   — post-checkout polling page

src/app/(app)/studio/_components/billing/
├── IntervalToggle.tsx      — monthly/yearly toggle (activate__toggle CSS)
├── PlanGrid.tsx            — 4-plan card grid with directional CTAs
├── PackGrid.tsx            — credit pack grid with shortfall pre-selection
├── ActivationPendingModal.tsx — polling modal (used in studio page)
├── BuyCreditsModal.tsx     — credit pack purchase modal (with balance, contextual banners for canceled/past_due)
└── PlanSelectionModal.tsx  — resubscribe / trial ended modal

src/app/(app)/workspace/[workspaceId]/settings/
└── page.tsx                — settings page with "Manage Plan" → Polar portal

scripts/reset-billing.mjs  — reset workspace billing state for testing

supabase/migrations/
├── 011_billing_tables.sql      — subscriptions, orders, trial_credits, billing_events
├── 012_add_credits_rpc.sql     — add_credits RPC
├── 013_trial_billing.sql       — billing_mode column + trial credit RPCs
└── 014_fix_subscription_status.sql — added 'incomplete' to status constraint
```
