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

## Batch 1 — `✅ DEPLOYED + VERIFIED ON PRODUCTION (2026-06-10)`
Live E2E: fresh signup → free row → 3 trial generations (20→11cr) → real $5 purchase → upgrade-in-place (paid/61cr/no expiry) → webhook clean, dispatch lag 2-3s.

## Batch 2 — Server-side model enforcement — `CODE COMPLETE, AWAITING HUMAN TESTS`

| Item | Status |
|---|---|
| `src/lib/billing/entitlements.ts` — allowlist, vendor-id normalization (deny unknown), `ModelLockedError`, `FREE_TRIAL_CREDITS` | ✅ |
| `gate.ts` — `canGenerate(..., modelId)` model check for free kind; `canUseVoiceTools()` helper | ✅ |
| `types.ts` — `model_locked` gate reason | ✅ |
| `engine.ts` — gate runs at ANY credit cost; first-video requires `kind='paid'`; throws `ModelLockedError` | ✅ |
| `/api/jobs` — 403 `{code:'model_locked'}`; 402 carries real gate message | ✅ |
| ElevenLabs `tts` + `voice-changer` routes — 403 for free kind (sub or paid trial required) | ✅ |
| tsc + eslint on touched files | ✅ clean |

### B2.5 — client-side fixes from first B2 test round
| Item | Status |
|---|---|
| `use-jobs.ts`: 403 model-gate treated as expected (console.info, no dev-overlay error) | ✅ |
| `studio/page.tsx`: `isFirstVideo` requires `kind='paid'` — kills 70% badge + discounted labels on free trials | ✅ |
| `use-billing-modal.ts`: `trialKind` exposed + `checkModelAllowed()` upgrade toast; `handleGenerate` runs model check BEFORE credit gate (no more wrong "Not enough credits" modal) | ✅ |

### B3a — Free-exhaustion modal + compare-plans retirement
| Item | Status |
|---|---|
| `FreeCreditsExhaustedModal` (new) — "You've used your free credits" + See options → /activate + Maybe later | ✅ |
| `use-billing-modal.ts`: `free_credits_exhausted` state; insufficient-credits branch kind-aware (free→new modal, paid→plans, sub→BuyCredits); `openBuyCredits` free kind → /activate | ✅ |
| Rendered in studio/page.tsx | ✅ |
| compare-plans links repointed → /activate (PlanSelectionModal, settings page). **Page deletion in B4** — /compare-plans is being retired; /activate is the single pricing surface | ✅ |
| Test account reset to free/20 | ✅ |

### B3b — Locked-model affordances + trial bar polish
| Item | Status |
|---|---|
| `RichPickerOption.locked` + RichPicker `onLockedSelect`; shared row renderer (desktop + mobile portal); locked rows dimmed w/ lock icon, click → toast, panel stays open | ✅ |
| CSS: `.rich-picker__row[data-locked]` dimmed meta, no hover, muted lock icon | ✅ |
| All 4 forms (`ImageCreateForm`, `ImageRemixForm`, `VideoCreateForm`, `VideoLipSyncForm`): `freeTrialActive` + `onLockedModelClick` props, locked mapping via entitlements | ✅ |
| ToolPanel threads props; studio page passes `trialKind==='free'` + `checkModelAllowed` | ✅ |
| Trial bar: kind-aware label ("Free trial · X credits left" / Upgrade), urgent ≤4cr free / ≤10cr paid | ✅ |
| tsc clean; no new lint errors (3 pre-existing baseline) | ✅ |

**Human tests (B3b):**
1. Free user, image model picker → GPT Image 2/1.5 + Ideogram dimmed with lock icon; nano-banana rows normal
2. Click a locked row → upgrade toast, selection unchanged, panel stays open
3. Video + lip sync pickers → ALL rows locked for free user
4. Trial bar reads "Free trial · X credits left · Upgrade"; goes amber at ≤4 credits
5. Paid-trial account (ask Claude to flip) → zero locks anywhere, bar reads "Trial · X credits left · Subscribe"

**Human tests (B2):** *(needs a FREE-kind account — fresh signup, or ask Claude to reset your test account back to free/20cr)*
1. Free user picks GPT Image / Ideogram in studio → generate → toast "This model isn't available on the free trial", no job created, credits unchanged
2. Free user picks a video model → generate → same block
3. Free user generates with nano-banana-2 / nano-banana-pro → works normally
4. Free user opens lip sync audio config → TTS preview → blocked (403)
5. $5 (paid) trial user → all models + TTS work; first video gets discount rates
6. Free user video attempt confirms NO first-video discount leaks (blocked before pricing anyway)

## Batch 3 — Studio UI gating, modals, credits bar — `PENDING`
useBillingModal trialKind + `free_credits_exhausted` + checkModelAllowed toast · RichPicker locked affordance · forms locked options + video tool lock · FreeCreditsExhaustedModal · credits bar polish · ActivationModal 402 handling.

**Human tests:** lock affordances visible for free user; locked-model click → toast with Upgrade link; 0-credit generate → exhausted modal → /activate; $5 user sees no locks; bar urgent when low; subscriber sees no bar.

## Batch 4 — /activate redesign + activation paywall + copy — `CODE COMPLETE, AWAITING HUMAN TESTS`

| Item | Status |
|---|---|
| `IntervalToggle` → 3-way `[$5 Trial \| Monthly \| Yearly]` (`showTrial` prop, `PricingTab` type); PlanSelectionModal + /plans consumers updated | ✅ |
| /activate: trial tab default, focused trial card (50cr · every model · no time limit), trial segment hidden when used, heading "Choose how to start", bottom trial section removed | ✅ |
| `UnlockVideoModal` (new): "Your ad is ready to render" — direct $5 checkout + InitiateCheckout pixel, plans link → /activate | ✅ |
| ActivationModal: free kind at video step → unlock modal (studio form prefilled in background); 402 mid-flow → FreeCreditsExhaustedModal (new `JobSubmitError` carries status) | ✅ |
| Deleted: `/compare-plans` page, dead `StepVideo.tsx` — zero remaining references | ✅ |
| Copy sweep: signup/signin trust lines, /plans 48h line, faq.ts trial answer, settings kind-aware detail + Upgrade CTA | ✅ |
| tsc clean; no new lint errors | ✅ |
| Test account reset to free/20 | ✅ |

**Human tests (B4):**
1. /activate as free user → 3-way toggle, **Yearly tab selected by default** (trial segment visible) → switching to $5 Trial shows focused trial card → "Start for $5" opens checkout (sandbox locally)
2. Toggle Monthly/Yearly → plan grid as before
3. Activation flow: images generate → "Create video in studio" → **"Your ad is ready to render" modal** → "Unlock for $5" opens checkout; "see plans" → /activate
4. After sandbox $5 purchase → /activate → trial segment GONE (Monthly/Yearly only)
5. With low credits (ask Claude to set) → activation image step → exhausted modal, not raw error
6. Signup page: "No credit card needed · Free credits to start"; no "48 hours" anywhere; /compare-plans → 404
7. Settings as free user → "You're on the free trial — X credits left." + Upgrade → /activate

**After tests pass: bundle deploy of B2+B2.5+B3a+B3b+B4** (build → commit → push; same procedure as B1).

### B4 polish rounds (all user-approved + tested)
- B4.1 rescue chip ("Keep $X/yr — go annual", amber, flips toggle) on /activate + /plans
- B4.2 trial card "keep testing" copy; yearly default tab; Starter seats badge removed
- B4.3 credits icon → `GiTwoCoins` via Icon override (`name="credits"`), used in bar/menu/modals
- B4.4 SOTA workspace rename (greyscale focus, auto-select, blur-save, kbd hints, spinner)
- B4.5 SOTA profile menu (identity header, billing context + action chip, dividers)
- B4.6 Crisp clickable over modals (pointer-events + interact-outside guard)
- B4.7 tertiary escape hatches: unlock modal "Skip for now" + home "take me to the studio"
- "Paid trial" naming in bar + settings

> **B4 ALL HUMAN TESTS PASSING (2026-06-10). Bundle deploy executing.**

## Bundle deploy — `✅ LIVE (commit e9cb54c, 2026-06-10)`
B2+B2.5+B3a+B3b+B4 pushed in one commit (41 files). Post-deploy sweep clean: site 200, zero billing_events errors, zero unprocessed events, no wrongly-locked rows. The full new offer structure is now live in production: model gating, exhaustion modals, /activate 3-way toggle, activation paywall + escape hatches.

**User live smoke test:** locked models as free user · /activate toggle · unlock modal renders at activation video step · /compare-plans 404.

**REMAINING: Batch 5 only** (backfill old `none` accounts, docs/scripts, Meta events verification).

## Batch 5 — Backfill + docs + events — `✅ COMPLETE (2026-06-10)`

| Item | Status |
|---|---|
| Backfill: **62 never-paid workspaces** granted free/20 rows (excluded: any non-archived sub incl. revoked). Idempotent record at `supabase/migrations/023_backfill_free_trials.sql`; applied via service script | ✅ |
| `pricing.md`: free trial + paid trial sections (no more 48h) | ✅ |
| `scripts/reset-billing.mjs`: new `free_trial` state; `trial_active` → paid kind/no clock; legacy lock state kept | ✅ |
| Meta events verification | ⬜ user: Events Manager — CompleteRegistration (signup), StartTrial ($5 purchase, deduped browser+CAPI), Subscribe |

**Human tests (B5):** log in as an old never-paid account → enters app with 20 credits, model gating applies; revoked/canceled accounts unchanged (no trial granted); Meta Events Manager shows the correct deduped stream for a fresh funnel run.

---

# PROJECT STATUS: ALL 5 BATCHES SHIPPED 🎉
The free-access funnel is fully live: `Sign Up → 20 free credits (nano-only) → limit moment → $5 trial lead / plans → conversion`. Remaining watch items: Meta Events Manager verification (user), conversion data over the coming days.
