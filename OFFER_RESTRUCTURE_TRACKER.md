# Offer Restructure Tracker — Free-Access Funnel

**Goal:** `Sign Up → instant access + 20 free credits → hit limit → paywall ($5 trial lead + subs)`
Replaces: `Sign Up → /activate paywall → access`.

## Locked decisions
- Free trial: **20 credits**, no clock, models limited to `nano-banana-2` + `nano-banana-pro` (all resolutions). ~$0.40 max vendor cost per account.
- $5 trial: 50 credits, **no expiry** (was 48h), no model limits, once per workspace. Remaining free credits roll over.
- Exhaustion modals: free → simple modal + CTA → /activate · $5 → PlanSelectionModal (subs only) · subscriber → BuyCreditsModal.
- /activate: 3-way toggle **[$5 Trial | Monthly | Yearly]**; trial tab hidden once used; trial users allowed in.
- Trial bar: credits-left (no countdown), CTA → /activate.
- Activation flow video step = paywall moment → "Your ad is ready to render" unlock modal ($5 direct checkout).
- Backfill all `billing_state='none'` workspaces with free credits.
- Meta: StartTrial stays on $5 purchase; CompleteRegistration pixel moved /activate → /home (`?welcome=1`).
- First-video discount: paid trial only.

---

## Batch 1 — Data model, provisioning, handler — `IN PROGRESS`

| Item | Status |
|---|---|
| Migration 022: `trial_credits.kind`, nullable `expires_at`, NULL active rows, free-trial trigger | ✅ written — `supabase/migrations/022_free_trial_credits.sql` |
| `types.ts`: `TrialKind`, `kind`, `expires_at: string\|null` | ✅ |
| `use-billing-state.ts` forceTrial dev mock updated | ✅ |
| `handler.ts handlePackOrder`: upgrade-in-place, order idempotency, no 48h, redeemed-rollover guard | ✅ |
| `process-billing-event.ts`: lock-scheduling removed | ✅ |
| `lock-expired-trial.ts`: skips NULL-expiry rows (in-flight sleeps safe) | ✅ |
| `TrialCountdownBar`: NULL expiry → credits-remaining text; "48-hour" copy dropped | ✅ |
| `checkout-success`: co-aware success + StartTrial requires `trial.kind==='paid'` | ✅ |
| Auth callback: new users → `/home?welcome=1`; pixel relocated to home page | ✅ |
| /activate guard: trial users allowed in; $5 section hidden once paid trial used; 48h copy dropped | ✅ |
| Migration applied to DB | ✅ applied (verified: trigger creates free rows; existing active rows un-clocked) |
| Lint + typecheck | ✅ tsc clean; 4 lint errors in touched files are pre-existing baseline |
| Fix A: resilient `inngest.send` in `engine.ts` (no 500 when Inngest unreachable; sweep dispatches) | ✅ |
| Fix B: TrialCountdownBar CTA → `/activate` (was compare-plans, which has no trial) | ✅ |

### ⚠️ Shared-DB discovery (2026-06-10)
`.env.development` and `.env.production` point to the **same Supabase project**. Migration 022 is therefore LIVE in production:
- New prod signups already get 20 free credits and enter the app (old guard bounces them off /activate).
- **Old deployed `handlePackOrder` breaks $5 purchases for post-migration workspaces** (charged, no credits — flags `trial_already_used`).
- Decision: **fast-track B1 deploy** after human tests pass. B2 (model gating) follows immediately; interim exposure capped at 20cr/account.

### Human tests — Batch 1
1. **Fresh signup** (new email) → lands on `/home`, NO /activate wall. Credits show **20** in nav menu. Trial bar reads "20 trial credits remaining".
2. **Generate an image** (any model — gating arrives in B2) → succeeds, credits drop.
3. **Buy $5 trial** (Polar sandbox) from /activate → checkout-success stays on "processing" until webhook lands, then success; balance = remaining + 50; StartTrial fires once (Meta test events).
4. **Try buying $5 trial again** → webhook flags `trial_already_used`, no credit change.
5. **Subscribe from trial** → trial credits added to wallet, trial row `redeemed`.
6. **Existing $5-trial account (pre-migration)** → no longer expires; bar shows credits remaining, not countdown.

## Batch 2 — Server-side model enforcement — `PENDING`
entitlements.ts · gate.ts modelId check · engine.ts ModelLockedError + paid-only first-video · /api/jobs 403 `model_locked` · gate ElevenLabs TTS/voice-changer.

**Human tests:** free user generating with non-nano model → 403 toast, no job, no credits taken; nano models work; TTS preview blocked for free; $5 user unrestricted + first-video discount; free user gets NO first-video discount.

## Batch 3 — Studio UI gating, modals, credits bar — `PENDING`
useBillingModal trialKind + `free_credits_exhausted` + checkModelAllowed toast · RichPicker locked affordance · forms locked options + video tool lock · FreeCreditsExhaustedModal · credits bar polish · ActivationModal 402 handling.

**Human tests:** lock affordances visible for free user; locked-model click → toast with Upgrade link; 0-credit generate → exhausted modal → /activate; $5 user sees no locks; bar urgent when low; subscriber sees no bar.

## Batch 4 — /activate redesign + activation paywall + copy — `PENDING`
3-way toggle page (new guard, trial tab hidden when used) · ActivationModal unlock modal at video step · copy sweep (signup/signin, plans page, faq.ts, settings).

**Human tests:** /activate as free user shows trial toggle → $5 checkout; trial tab hidden after use; subscriber redirected home; full activation flow: images generate → video step unlock modal → $5 checkout → video generates.

## Batch 5 — Backfill + docs + events — `PENDING`
Backfill free rows for `none` workspaces (no sub, no trial row) · pricing.md/scripts/docs · Meta event stream verification.

**Human tests:** old never-paid account → enters app with 20 credits; revoked/canceled accounts unchanged; Events Manager shows CompleteRegistration → StartTrial → Subscribe correctly deduped.
