@AGENTS.md

# Vynlo — AIGC Platform

## Project Overview
Vynlo is an AI-Generated Content (AIGC) platform for creating unlimited UGC ads. Built with Next.js 16, React 19, and Tailwind CSS v4. Currently in v0.1.0 with demo/mock data — no backend API integration yet.

## Tech Stack
- **Framework**: Next.js 16.2.3 (App Router, Turbopack)
- **React**: 19.2.4
- **Language**: TypeScript 5
- **Styling**: Tailwind CSS v4 (CSS-first config via `@theme inline` in `globals.css`, no `tailwind.config.js`)
- **Icons**: Material Symbols Outlined (marketing), Lucide (app UI) — see `_components/ui/Icon.tsx`
- **Fonts**: Space Grotesk (display/headings, 700 only), Inter (body/labels, 400/500/600)
- **Analytics**: @vercel/analytics
- **Package Manager**: npm

## Project Structure
```
src/app/
├── layout.tsx              — Root layout (fonts, metadata, analytics)
├── page.tsx                — Landing page (marketing)
├── globals.css             — Tailwind v4 theme tokens, custom classes
├── design-system/          — Design tokens, fonts, assets (app-wide)
├── opengraph-image.tsx     — OG image generation
└── (app)/                  — App route group (studio shell)
    ├── layout.tsx          — StudioProvider + StudioShell wrapper
    ├── home/page.tsx       — Home view with media selection
    ├── studio/
    │   ├── page.tsx        — Main creation workspace
    │   ├── layout.tsx      — Studio-specific layout
    │   ├── _components/    — Studio UI (see below)
    │   └── _lib/           — State, types, data, utilities
    ├── projects/page.tsx   — Projects management
    └── uploads/page.tsx    — Asset library
public/                     — Static images (logos, product shots)
```

### Studio Components (`src/app/(app)/studio/_components/`)
- `layout/` — StudioShell, TopBar, SectionNav
- `tool/` — ToolPanel, and forms: ImageCreateForm, ImageRemixForm, ImageSkinForm, ImageUpscaleForm, VideoCreateForm, VideoLipSyncForm, VideoMotionForm, VideoExtendForm; feature components: AudioConfigModal, VoiceChangerPanel, VoicePicker, VideoImageUploader
- `output/` — Output panel, AssetBrowser, ActiveCard, HistoryView, UploadsView, ProjectsView, ProjectPicker, SelectionBar, DraggableThumb, UseAssetPopover
- `filter/` — AppliedFilters, FilterPopover
- `modal/` — AssetModal
- `home/` — HomeView
- `ui/` — **Reusable primitives**: Icon, FieldLabel, UploadZone, Segmented, Select, PillToggle, ToggleRow, RichPicker, RatioDropdown, ControlRenderer, PromptModal, ToolGrid, AudioFileDisplay, RecordingIndicator, RecordButton, VoiceRecorder

### Studio Lib (`src/app/(app)/studio/_lib/`)
- `studio-context.tsx` — React Context + `useStudio()` hook (collapsed, media, hasMounted)
- `types.ts` — All TypeScript interfaces (Asset, FormsState, OutputState, Filters, etc.)
- `data.ts` — Mock data, model options (Flux Pro, Ideogram, SDXL, Seedance, Kling, Veo), ratios, durations
- `filter-utils.ts` — Date/type filtering predicates
- `favorites.ts` — Favorites state with `useSyncExternalStore`
- `asset-pipe-config.ts` — Drag/drop MIME types, slot accept config, tool routing

## Architecture Patterns
- **State**: React Context (`StudioProvider`) + localStorage persistence (`vynlo-shell-state`)
- **Data**: All mock/sample data in `_lib/data.ts` — generation is simulated with progress animation
- **Components**: Underscore-prefixed folders (`_components/`, `_lib/`) for internal modules, grouped by feature
- **Forms**: `FormsState` union type with `setForm()` patch pattern; forms populate from URL/asset drops
- **Drag & Drop**: Custom MIME type (`application/x-vynlo-asset`), slot-based accept config

## Component Rules (MANDATORY)
- **Primitives in `ui/`, features in `tool/`**: Any UI element used in 2+ places MUST be a standalone component in `_components/ui/`. Form-specific components live in `_components/tool/`
- **Dumb components**: UI primitives must be presentational — receive all data via props, no direct imports from `_lib/` hooks or data files. The parent passes data down
- **No inline duplication**: Never copy-paste markup that already exists as a component. If you need a button, dropdown, file display, recording indicator, etc., import the existing primitive from `ui/`
- **Before creating new UI**: Check `_components/ui/` for an existing component that does what you need. Only create a new one if nothing fits
- **New components = reusable**: When creating a new UI element, build it as a generic, props-driven component in `ui/` first, then use it in `tool/`. Even if it's only used once today, another tool may need it tomorrow
- **Single source of styling**: Each primitive owns its CSS class. Don't create parallel class names for the same visual pattern (e.g., don't have both `.vc-file-display` and `.audio-file-display` for the same thing)

## Design System
- **Source of truth**: `src/app/design-system/colors_and_type.css` — all tokens, type scale, and component classes live here
- **Assets**: `src/app/design-system/assets/` — logo, product images
- **Fonts**: `src/app/design-system/fonts/` — bundled TTFs (Space Grotesk Bold, Inter Regular); in Next.js these are loaded via `next/font/google` in root layout instead
- **Brand accent**: `#00FF6A` — reserved ONLY for primary CTA buttons (Generate, Apply, Export). Never as nav fill, pill fill, selection border, or toggle state. Text on green is `var(--on-accent)` (`#080808`), never white
- **Greyscale design system**: All interactive states (active, selected, hover, focus) use the greyscale. Green = action, grey = structure
- **Dark theme elevation**: `--bg` `#080808` → `--surface` `#111111` → `--surface-low` `#1A1A1A` → `--surface-high` `#222222` → `--surface-highest` `#2C2C2C`
- **Border scale**: `--border` `#1E1E1E` → `--border-default` `#2A2A2A` → `--border-strong` `#3A3A3A` → `--border-emphasis` `#505050`
- **CSS tokens**: `:root` custom properties in `colors_and_type.css` (accent, surfaces, text, borders, semantic, radii, shadows, spacing, z-index, motion). Tailwind theme tokens in `globals.css` `@theme inline` block should stay in sync
- **Logo**: The "y" in Vynlo always uses `var(--accent)` green — it's the brand mark
- **Type scale**: Space Grotesk 700 for headings (H1–H4), Inter for body/labels. All sizes and classes defined in `colors_and_type.css` under `.vynlo` scope
- **Key classes**: `.glass-nav`, `.green-glow-shadow`, `.featured-video-shadow`, `.animate-fade-in-up`, `.accent-phrase`
- **Design origin**: UI was prototyped in Claude Design (handoff bundle in `~/Downloads/vynlo-shell/`)

## Development
- Dev server: `npm run dev` (port 3000)
- Build: `npm run build`
- Lint: `npm run lint`

## Conventions
- Use the `@/*` import alias for imports from `src/`
- Follow Next.js App Router conventions for routing and layouts
- Use Tailwind CSS for styling — avoid CSS modules or styled-components
- Single responsive breakpoint: `md:` (768px). Mobile-first, base = mobile
- Sentence case for all UI copy except badges/labels/captions (uppercase)
- Button text should describe the outcome, not the action ("Create my video" not "Submit")
