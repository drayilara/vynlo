# Vynlo Home Page — Product Decisions

## Context

This document summarises the decisions made for the Vynlo home page redesign, the reasoning behind each decision, and the activation flow we are building. It is intended as a briefing for the engineering agent implementing these changes.

---

## Problem

The current home page is a **workspace interface, not an activation interface**. It presents an open-ended prompt ("What are we making?") alongside a template shelf and a recent projects list. For a first-time user this creates no clear path forward — they arrive, feel lost, and bounce before reaching any aha moment.

The aha moment for Vynlo is seeing a finished UGC ad featuring the user's own product. Nothing on the current page moves them toward that.

---

## Decisions

### 1. Two distinct home page states based on asset history

**Decision:** Track whether the user has ever created an asset. Gate the home page experience on this condition.

- `asset_count === 0` → Show the **activation home** (described below)
- `asset_count > 0` → Redirect directly to **Studio** on login

**Why:** Once a user has completed their first ad, the activation home has no value. Showing it again would feel patronising and add unnecessary friction. The condition is already available from billing/credit tracking infrastructure — this is a near-zero-cost implementation.

---

### 2. Activation home — stripped to essentials

**Decision:** Remove the following from the home page entirely:

- Template shelf
- Recent projects / "Jump back in" section
- Sample output videos

**Why templates are removed (for now):** A full template system risks 3–5 days of scope creep. The activation path (see below) is a single opinionated guided flow that serves the same purpose for first-time users. Templates can be revisited in a later sprint once drop-off data is available.

**Why sample videos are removed:** Users have already seen Vynlo's output quality on the landing page and through the auth flow. Repeating it on the home page signals low confidence and adds noise. They are past the convincing stage — they signed up.

**Why the projects section is removed:** It is only useful for returning users. Returning users will be redirected to Studio directly, so this section serves no one.

---

### 3. Activation home — layout

The activation home should contain only:

1. **Greeting** — keep the existing personalised greeting (e.g. "Afternoon, Sol."). It is warm and sets the right tone.
2. **Primary CTA** — one large, central button: `Create Your First Ad`
3. **Secondary CTA** — a smaller, lower-hierarchy link: `Go to Studio`

**Why this fork:** The primary CTA leads into the guided activation flow (see below). The secondary gives returning-ish users or explorers an escape hatch to the full Studio without forcing them through the guided flow. The visual hierarchy does the work — new users follow the primary, confident users skip it.

---

### 4. Tutorial video — moved to Studio

**Decision:** Remove any tutorial video from the home page. Place it contextually inside the Studio.

**Why:** The tutorial is most useful when the user is inside the tool and needs orientation. Placing it on the home page before they have done anything is premature. In-context placement in Studio means they encounter it at the moment they actually need it.

---

### 5. Guided activation flow — "Create Your First Ad"

Clicking the primary CTA opens a modal / ad hoc guided flow. This is a **one-time activation path**, not a permanent feature of the product UI. It is separate from the standard Studio creation flow.

**The flow — four steps:**

**Step 1 — Drop your product**
The user uploads an image of their own product. This is intentionally personal. Seeing their actual product in the output is the core of the aha moment.

**Step 2 — Pick an actor**
The user selects from Vynlo's existing actor library. This step is visual and fast — it is a pick, not a creation task.

**Step 3 — Script**
The user sees a pre-written script, auto-generated based on their product. They can edit it or regenerate it.

> **Critical implementation note:** The script field must never be blank. Auto-generate is the default. A blank script field is the highest drop-off risk in the entire flow. The user should always arrive at this step with a script already populated.

**Step 4 — Generate and pick an image**
The system generates a set of images. The user picks one. This is the first moment they see their product rendered in a UGC-style ad — the aha moment.

**Optional final step — Create a video**
After picking an image, the user is offered the option to turn it into a video. This is optional and positioned as a natural next step, not a gate.

> **Note on flow logic:** The image step cannot be skipped before the video step. The video generation requires a selected image as input. This constraint is a product reality, not a design problem — the four-step flow reflects the actual pipeline correctly.

---

## What we are not building yet

- Full template library
- Returning user personalisation beyond the asset count redirect
- Any changes to the Studio itself (out of scope for this sprint)

---

## Implementation notes

- The `asset_count` check should happen at session load / route entry. Redirect to Studio if `> 0`.
- The guided flow is a modal or dedicated route — it does not need to be part of the main Studio architecture.
- The auto-generate script in Step 3 can use the product image from Step 1 as context input.
- Once a user completes the flow and has their first asset, the home page state flips permanently to Studio redirect.