# Home Page Redesign — Progress Tracker

## Stages

### Stage 1: Asset Count Gate & Redirect
- [ ] Check asset_count at route entry
- [ ] Redirect to Studio if asset_count > 0
- [ ] Show activation home if asset_count === 0
- **Status:** Skipped for now — will gate later

### Stage 2: Activation Home Page
- [x] Strip HomeView (removed templates, recent projects, media buttons)
- [x] Keep personalized greeting ("Hello, {name}")
- [x] Name uses first name + lodash capitalize
- [x] Primary CTA: "Create Your First Ad" (green)
- [x] Secondary CTA: "Go to Studio" (text link)
- [x] Vertically centered layout
- **Status:** Complete

### Stage 3: Activation Modal — "Create Your First Ad"
- [x] Modal shell (ActivationModal.tsx) — 70vw, max 900px, flex layout
- [x] Dot progress bar (4 dots, step 5 beyond)
- [x] Back/Continue navigation with validation gates
- [x] Radix Dialog with visually hidden title for a11y
- [x] Footer pinned at bottom, body scrolls
- **Status:** Complete

### Stage 4: Step 1 — Drop Your Product
- [x] Drag-and-drop upload zone
- [x] File picker (PNG, JPG, WebP)
- [x] Preview with clear button
- [x] Blob URL cleanup on clear/unmount
- **Status:** Complete

### Stage 5: Step 2 — Pick an Actor
- [x] 3-column grid with 3:4 aspect ratio images
- [x] Selected state (green border + glow)
- [x] Expand button on hover → ImagePreviewModal lightbox
- [x] Lightbox prev/next navigation with counter
- [x] "Use this actor" button in lightbox
- [x] "See all actors" link → opens full ActorPickerModal
- [x] Selection from full modal auto-advances to step 3
- **Status:** Complete

### Stage 6: Step 3 — Script
- [x] Pre-populated script (never blank)
- [x] Editable textarea
- [x] Regenerate button cycles mock scripts
- [ ] Wire to real AI script generation API
- **Status:** UI complete, API mock

### Stage 7: Step 4 — Generate & Pick Image
- [x] Auto-generate on step entry (simulated 2s delay)
- [x] 3-column grid reusing actor card styles (3:4 ratio)
- [x] Selected state with green border
- [x] Expand → lightbox with prev/next + "Use this image"
- [x] Regenerate button in footer
- [x] Footer: Regenerate | [Back, Continue] | Skip to Studio
- [ ] Wire to real job engine (useSubmitJob)
- **Status:** UI complete, generation mock

### Stage 8: Step 5 — Create Video
- [x] Choice screen: "Help me create a script" / "I'll write it myself"
- [x] AI-assist pre-fills editable script with regenerate
- [x] Manual mode shows blank textarea
- [x] Product name optional input
- [x] Footer: [Back, Create video] | Skip to Studio
- [x] Generating state with spinner
- [x] Video ready state with preview + "Go to Studio"
- [ ] Wire to real video job submission
- **Status:** UI complete, generation mock

## Files Created
- `src/app/(app)/studio/_components/modal/ActivationModal.tsx`
- `src/app/(app)/studio/_components/modal/activation/StepUpload.tsx`
- `src/app/(app)/studio/_components/modal/activation/StepActor.tsx`
- `src/app/(app)/studio/_components/modal/activation/StepScript.tsx`
- `src/app/(app)/studio/_components/modal/activation/StepGenerate.tsx`
- `src/app/(app)/studio/_components/modal/activation/StepVideo.tsx`

## Files Modified
- `src/app/(app)/home/page.tsx` — wired modal + auth name
- `src/app/(app)/studio/_components/home/HomeView.tsx` — activation layout
- `src/app/(app)/studio/shell.css` — all .activation__* CSS
- `src/app/(app)/studio/_components/output/HistoryView.tsx` — fixed pre-existing JobCard props bug

## What's Left (Logic/Integration)
1. Asset count gate (Stage 1)
2. Real script generation API (Step 3 + Step 5)
3. Real image generation via job engine (Step 4)
4. Real video generation via job engine (Step 5)
5. Product image upload to server before job submission
