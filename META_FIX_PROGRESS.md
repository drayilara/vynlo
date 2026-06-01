# Meta Pixel/CAPI fix — session handoff

Status: **Integration GREEN and verified** for the explicitly-coded events. The final two fixes (the
real root cause of the Events Manager warnings) are **applied to disk but NOT yet verified live** —
they need a browser hard-reload + one sandbox checkout to confirm. Nothing committed/pushed.

## The original problem (Meta Events Manager warnings on Subscribe)
1. "Only **67%** of Subscribe events are sending a valid value."
2. "Prices in value parameter are the **same** for all web Subscribe events."

## ROOT CAUSE (found via audit) — Meta `autoConfig` auto-detected button clicks
The Meta pixel ships with automatic event detection ON (`autoConfig` default true). It was inferring
valueless "Subscribe" events from ordinary button clicks (logout `nav__menu-item--danger`, profile
`nav__profile`), tagged **"Automatically"**, carrying `buttonText`/`buttonFeatures` instead of a
`value`. Those junk events drag the valid-value rate down (the 67%) and make every Subscribe look
identical (the "prices are the same"). Our real coded Subscribe was always correct.

---

## CODE CHANGES — STATE OF EACH

### Applied to disk + LIVE-VERIFIED
| File | Change | Verified by |
|---|---|---|
| `src/app/(onboarding)/workspace/[workspaceId]/activate/page.tsx` | `handleCheckout` first line: `if (user?.email) identifyUser(user.email, user.id)` | Browser InitiateCheckout now shows Email in Advanced Matching |
| `.env.development` | added `META_TEST_EVENT_CODE=TEST79515` | CAPI logs show the code; server events route to Test Events tab |
| `meta-pixel.ts`, `meta-capi.ts`, `billing/handler.ts`, `api/billing/checkout/route.ts`, `api/auth/callback/route.ts` (prior session) | dedup event_ids, awaited CAPI, numeric `value`, Subscribe value derived from billing state | Subscribe + InitiateCheckout fire non-zero per-plan value; browser↔server **dedup confirmed** ("Deduplicated" badges, matching event_ids) |

### Applied to disk — NOT YET VERIFIED LIVE (verify first on restart)
**File: `src/app/layout.tsx`** — the `id="meta-pixel"` inline `<Script>` (~line 71-73). Two edits,
both already saved:
1. `strategy="afterInteractive"` → **`strategy="beforeInteractive"`** — defines `window.fbq` before
   React mount effects run, so the activate page's mount-time browser `CompleteRegistration` is no
   longer dropped (`[meta-pixel] fbq not ready — dropped`). Verified against Next 16 Script docs:
   beforeInteractive inline scripts must live in the root layout (they do), are hoisted to `<head>`,
   and run before hydration; the fbq stub queues calls until fbevents.js loads.
2. Added **`fbq('set','autoConfig',false,'1294033149592005');`** before `fbq('init',...)` — kills the
   junk auto-Subscribe button-click events (root cause above). Safe: we do our own Advanced Matching
   via `identifyUser` and fire standard events explicitly; PageView (`MetaPageView`) is unaffected.

Current inline body tail on disk:
`…fbevents.js');fbq('set','autoConfig',false,'1294033149592005');fbq('init','1294033149592005');`

---

## VERIFY THESE TWO on restart (the disk-but-unverified changes)
The single dev server (user's foreground, port 3000) auto-recompiles the `.tsx` edit — no restart
needed (env already loaded). Just **hard-reload** (`Cmd+Shift+R`) the activate page, then:
1. Click logout + profile + other nav buttons → Meta **Test Events** tab shows **zero**
   "Subscribe … Automatically" rows.
2. Browser console: no `[meta-pixel] fbq not ready — dropped CompleteRegistration`; a browser
   CompleteRegistration appears and **merges** with the server copy (`completeregistration:<wsId>`).
3. Run one paid-plan sandbox checkout → Subscribe + InitiateCheckout still merge Browser+Server with
   correct per-plan `value` (regression check). Repeat with a 2nd plan → value differs.

---

## CLEANUP BEFORE SHIPPING
- Remove `META_TEST_EVENT_CODE=TEST79515` from `.env.development` (dev-only test routing).
- **CRITICAL (separate task):** add `META_CAPI_ACCESS_TOKEN` to **Vercel production** env. It's in
  `.env.development` but missing from prod → prod CAPI is currently dark (pixel-only). The pixel
  fixes alone already clear the warnings in prod, but CAPI adds server-side value backup + dedup.

## Key facts to keep
- PIXEL_ID `1294033149592005`; Meta API v22.0; test_event_code `TEST79515`.
- Plan values: scale_yearly $2870, scale_monthly $299, growth_yearly $960.
- Dedup keys: browser `subscribe:${state.sub.polar_subscription_id}` === server `subscribe:${sub.id}`.
- Project rule: ONE dev server instance only; user runs their own in the terminal.
- AGENTS.md: read `node_modules/next/dist/docs/` before writing Next 16 code.
