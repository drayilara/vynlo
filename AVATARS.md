# Actors — Implementation Tracking

> Feature name: **Actors**

## Status Overview

| Layer | Status |
|-------|--------|
| Client-facing (picker modal, triggers, preview) | Done |
| Backend (tables, API routes, storage) | Done |
| Admin registry (page + promote from results) | Done |
| Favorites (workspace-scoped, yellow heart) | Done |
| Real actor images | Pending — creative process, will do separately |

---

## Client-Facing Layer — DONE

| Component | Files |
|-----------|-------|
| Actor picker modal (split layout, 3 views, 3 filters) | `_components/modal/ActorPickerModal.tsx` |
| Additive multi-select filters (Gender, Niche, Age) | ActorPickerModal.tsx |
| Nav views: All Vynlo Actors / My Actors / Favorites | ActorPickerModal.tsx |
| Full-page image preview with 8-step zoom (25% increments) | `_components/ui/ImagePreviewModal.tsx` |
| Expand icon on actor cards (hover to reveal) | ActorPickerModal.tsx + shell.css |
| "Browse actors" trigger in UploadZone | `_components/ui/UploadZone.tsx` |
| Wired into all ref image surfaces | VideoImageUploader, VideoLipSyncForm, ImageRemixForm |
| Reference image preview (click filled image to zoom) | UploadZone filled state, RefsMode thumbs, Remix thumbs |
| User actor upload (immediate, no name prompt) | ActorPickerModal + `POST /api/user-actors` |
| User actor rename (pencil icon, modal) | ActorPickerModal + `PATCH /api/user-actors/[id]` |
| User actor delete (confirmation modal) | ActorPickerModal + `DELETE /api/user-actors/[id]` |
| Upload card first in My Actors grid | ActorPickerModal.tsx |
| Cover URL display (`cover_url || image_url`) | All card img tags |
| Cover generation on user upload (Sharp, 480px WebP) | `POST /api/user-actors` |
| Name capitalization at display time | `capitalize()` helper in ActorPickerModal |
| Dynamic import of modal (bundle splitting) | `next/dynamic` in all 3 form consumers |
| "Save as actor" on generated results | HistoryItem context menu → studio page handler |
| "Save as system actor" on results (admin only) | HistoryItem context menu → metadata form modal |

## Backend Layer — DONE

| Component | Files |
|-----------|-------|
| `actors` table (system actors) | `migrations/016_actors.sql` |
| `user_actors` table (user-uploaded) | `migrations/017_user_actors.sql` |
| `actor_favorites` table (workspace-scoped) | `016_actors.sql` + `019_favorites_workspace.sql` |
| `cover_url` column on both tables | `migrations/018_actor_covers.sql` |
| `actors` storage bucket (public) | `016_actors.sql` |
| RLS: system actors read-only, user actors own-rows, favorites workspace-scoped | Migrations |
| `GET /api/actors` — system + user + favorites + isAdmin | `src/app/api/actors/route.ts` |
| `POST /api/user-actors` — upload with cover generation | `src/app/api/user-actors/route.ts` |
| `PATCH /api/user-actors/[id]` — rename | `src/app/api/user-actors/[id]/route.ts` |
| `DELETE /api/user-actors/[id]` — ownership check | `src/app/api/user-actors/[id]/route.ts` |
| `POST /api/actors/[id]/favorite` — toggle (workspace-scoped) | `src/app/api/actors/[id]/favorite/route.ts` |
| `useActors()` hook — SWR, optimistic favorites/delete/rename | `src/app/(app)/studio/_lib/use-actors.ts` |
| Seed SQL (40 placeholder actors, 5 verticals) | `supabase/seed-actors.sql` |

## Admin Registry — DONE

| Component | Files |
|-----------|-------|
| `isAdmin()` helper (env var `ADMIN_USER_IDS`) | `src/lib/auth/admin.ts` |
| `GET /api/admin/actors` — list all (inc. inactive) | `src/app/api/admin/actors/route.ts` |
| `POST /api/admin/actors` — create (file upload or URL, cover gen) | `src/app/api/admin/actors/route.ts` |
| `PATCH /api/admin/actors/[id]` — update metadata/active | `src/app/api/admin/actors/[id]/route.ts` |
| `DELETE /api/admin/actors/[id]` — hard delete | `src/app/api/admin/actors/[id]/route.ts` |
| `POST /api/admin/actors/reorder` — bulk sort_order | `src/app/api/admin/actors/reorder/route.ts` |
| Admin page `/admin/actors` — table with drag reorder | `src/app/admin/actors/page.tsx` |
| Admin layout with auth check | `src/app/admin/layout.tsx` |
| Drag-to-reorder via @dnd-kit | `src/app/admin/actors/page.tsx` |
| Multi-select with bulk delete | `src/app/admin/actors/page.tsx` |
| Add/Edit modal (file + name + gender + age + niche) | `src/app/admin/actors/page.tsx` |
| Toggle active/inactive | `src/app/admin/actors/page.tsx` |
| `isAdmin` in GET /api/actors response | `src/app/api/actors/route.ts` |

## Favorites — DONE

| Component | Files |
|-----------|-------|
| Workspace-scoped (not user-scoped) | `migrations/019_favorites_workspace.sql` |
| `favorited_by` audit column | `019_favorites_workspace.sql` |
| Toggle from Library view (heart on system actor cards) | ActorPickerModal.tsx |
| Toggle from Favorites view (heart to unfavorite) | ActorPickerModal.tsx |
| Filled yellow heart when active (`#FACC15`, font-variation-settings FILL 1) | shell.css |
| Optimistic toggle via SWR | use-actors.ts |

---

## Data Model (Current)

### `actors` (system)
```
id, name, image_url, cover_url, gender, age_range, vertical, sort_order, active, created_at
```
RLS: read-only for all authenticated users.

### `user_actors` (user-uploaded)
```
id, user_id, workspace_id, image_url, cover_url, name, created_at
```
RLS: own rows only.

### `actor_favorites`
```
workspace_id, actor_id (PK composite), favorited_by, created_at
```
RLS: workspace members only.

---

## Architecture Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Feature name | Actors | Maps to "casting" mental model |
| Separate tables | `actors` + `user_actors` | Clean separation, no RLS complexity |
| Favorites scope | Workspace, not user | Team members share favorites |
| Cover URLs | 480px WebP, 80% quality via Sharp | Matches existing asset cover pattern |
| User upload | Image only, name optional | Minimal friction |
| Admin check | `ADMIN_USER_IDS` env var | Simple, no DB role table needed |
| Filters | Additive multi-select, no "All" pills | Less clutter, "All Vynlo Actors" nav handles reset |
| Reorder | @dnd-kit drag handles | Standard, accessible |

---

## Pending

| Item | Notes |
|------|-------|
| Real actor images | Generate in Vynlo Studio, register via admin page. Creative process — separate effort |
| Apply migrations | 016-019 need to be run via Supabase Dashboard SQL Editor |
| Set `ADMIN_USER_IDS` env var | Add Supabase user UUID to `.env.development` and `.env.production` |
| Run seed SQL | `supabase/seed-actors.sql` — after migrations, before real images |
