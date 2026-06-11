import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { FormsState } from '@/app/(app)/studio/_lib/types';
import { IMAGE_TOOLS, VIDEO_TOOLS } from '@/app/(app)/studio/_lib/data';
import { createClient } from '@/lib/supabase/client';

/* ── Defaults ── */

const FORM_DEFAULTS: FormsState = {
  imageCreate: { prompt: '', model: 'auto', controls: { aspect_ratio: '9:16', resolution: '4K' } },
  videoCreate: { prompt: '', images: [], imageMode: 'frames', model: 'seedance2', aspectRatio: '9:16', duration: 8, quality: 'standard', draftMode: false, generateAudio: true },
  lipsync:     { actor: null, audioConfig: null, model: 'seedance2', prompt: '', aspectRatio: '9:16', resolution: '720p', duration: 5, draftMode: false },
  remix:       { prompt: '', model: 'auto', sources: [], controls: { aspect_ratio: 'auto', resolution: '4K' } },
};

/* ── Helpers ── */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const DEFAULTS_MAP = FORM_DEFAULTS as any as Record<string, Record<string, unknown>>;
const FORM_KEYS = Object.keys(FORM_DEFAULTS);

/** Deep-merge saved form data with defaults so new fields are never missing. */
function mergeFormsWithDefaults(saved: Record<string, Record<string, unknown>>): FormsState {
  const merged: Record<string, Record<string, unknown>> = {};
  for (const key of FORM_KEYS) {
    merged[key] = saved[key]
      ? { ...DEFAULTS_MAP[key], ...saved[key] }
      : { ...DEFAULTS_MAP[key] };
  }
  // Never restore media references — blob URLs are revoked on page unload,
  // signed URLs expire after 1 hour. They must be added fresh each session.
  if (merged.lipsync) {
    merged.lipsync.audioConfig = null;
    merged.lipsync.actor = null;
  }
  if (merged.videoCreate) {
    merged.videoCreate.images = [];
  }
  if (merged.remix) {
    merged.remix.sources = [];
  }
  return merged as unknown as FormsState;
}

function validateToolPerMedia(tpm: Record<string, string | null> | null | undefined): Record<string, string | null> {
  const imageIds = IMAGE_TOOLS.map(t => t.id);
  const videoIds = VIDEO_TOOLS.map(t => t.id);
  const result: Record<string, string | null> = { image: null, video: null };
  if (tpm) {
    if (tpm.image && imageIds.includes(tpm.image)) result.image = tpm.image;
    if (tpm.video && videoIds.includes(tpm.video)) result.video = tpm.video;
  }
  return result;
}

/* ── Store interface ── */

interface StudioFormStore {
  toolPerMedia: Record<string, string | null>;
  forms: FormsState;
  toolW: number;
  setTool: (media: string, tool: string | null) => void;
  patchForm: (key: string, patch: Record<string, unknown>) => void;
  setForms: (forms: FormsState) => void;
  setToolW: (w: number) => void;
  loadFromDb: (userId: string) => Promise<void>;
}

/* ── DB hydration re-apply hook ── */

let pendingReapply: (() => void) | null = null;

/**
 * Registers a one-shot callback invoked when the next `loadFromDb` settles —
 * `loadFromDb` REPLACES forms (stripping media refs), so a patch made around
 * hydration time must be re-applied once if a load lands after it.
 * Expires after `windowMs` if no load fires.
 */
export function reapplyAfterNextDbLoad(fn: () => void, windowMs = 15_000): void {
  pendingReapply = fn;
  setTimeout(() => {
    if (pendingReapply === fn) pendingReapply = null;
  }, windowMs);
}

function settleDbLoad() {
  if (pendingReapply) {
    const fn = pendingReapply;
    pendingReapply = null;
    fn();
  }
}

/* ── Debounced DB sync ── */

let dbTimer: ReturnType<typeof setTimeout> | null = null;

function scheduleDatabaseSync(userId: string) {
  if (dbTimer) clearTimeout(dbTimer);
  dbTimer = setTimeout(async () => {
    try {
      const state = useStudioFormStore.getState();
      const supabase = createClient();
      // Strip media references before persisting — they can't be restored across sessions
      const forms = {
        ...state.forms,
        lipsync: { ...state.forms.lipsync, audioConfig: null, actor: null },
        videoCreate: { ...state.forms.videoCreate, images: [] },
        remix: { ...state.forms.remix, sources: [] },
      };
      await supabase.from('studio_drafts').upsert({
        user_id: userId,
        tool_per_media: state.toolPerMedia,
        forms,
        tool_w: state.toolW,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'user_id' });
    } catch { /* silent — localStorage is the primary persistence */ }
  }, 2000);
}

let _syncUserId: string | null = null;
export function enableDbSync(userId: string) { _syncUserId = userId; }
export function disableDbSync() { _syncUserId = null; }

/* ── Store ── */

export const useStudioFormStore = create<StudioFormStore>()(
  persist(
    (set, get) => ({
      toolPerMedia: { image: null, video: null },
      forms: FORM_DEFAULTS,
      toolW: 420,

      setTool: (media, tool) => {
        set(s => ({ toolPerMedia: { ...s.toolPerMedia, [media]: tool } }));
        if (_syncUserId) scheduleDatabaseSync(_syncUserId);
      },

      patchForm: (key, patch) => {
        set(s => ({
          forms: {
            ...s.forms,
            [key]: { ...(s.forms as unknown as Record<string, Record<string, unknown>>)[key], ...patch },
          } as unknown as FormsState,
        }));
        if (_syncUserId) scheduleDatabaseSync(_syncUserId);
      },

      setForms: (forms) => {
        set({ forms });
        if (_syncUserId) scheduleDatabaseSync(_syncUserId);
      },

      setToolW: (w) => {
        set({ toolW: w });
        if (_syncUserId) scheduleDatabaseSync(_syncUserId);
      },

      loadFromDb: async (userId: string) => {
        try {
          const supabase = createClient();
          const { data, error } = await supabase
            .from('studio_drafts')
            .select('tool_per_media, forms, tool_w')
            .eq('user_id', userId)
            .single();

          if (error || !data) return;

          set({
            toolPerMedia: validateToolPerMedia(data.tool_per_media as Record<string, string | null> | null),
            forms: mergeFormsWithDefaults(data.forms as Record<string, Record<string, unknown>> ?? {}),
            toolW: typeof data.tool_w === 'number' ? data.tool_w : 420,
          });
        } catch { /* silent */ } finally {
          settleDbLoad();
        }
      },
    }),
    {
      name: 'vynlo-studio-forms',
      version: 1,

      partialize: (state) => ({
        toolPerMedia: state.toolPerMedia,
        forms: state.forms,
        toolW: state.toolW,
      }),

      migrate(persisted, version) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const state = persisted as any;

        if (version < 1 && state?.forms?.videoCreate) {
          if (state.forms.videoCreate.model === 'auto') state.forms.videoCreate.model = 'seedance2';
          const qMap: Record<string, string> = { good: 'standard', better: 'hd', best: 'cinema' };
          const q = state.forms.videoCreate.quality;
          if (q && qMap[q]) state.forms.videoCreate.quality = qMap[q];
        }

        return state as StudioFormStore;
      },

      merge(persisted, current) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const p = persisted as any;
        if (!p) return current;

        return {
          ...current,
          toolPerMedia: validateToolPerMedia(p.toolPerMedia),
          forms: p.forms ? mergeFormsWithDefaults(p.forms) : current.forms,
          toolW: typeof p.toolW === 'number' ? p.toolW : current.toolW,
        };
      },

      // One-time migration from old vynlo-shell-state localStorage key
      onRehydrateStorage: () => {
        return (_state, error) => {
          if (error) return;

          try {
            const hasOwnData = localStorage.getItem('vynlo-studio-forms');
            if (hasOwnData) return;

            const raw = localStorage.getItem('vynlo-shell-state');
            if (!raw) return;
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const old: any = JSON.parse(raw);

            if (old.toolPerMedia || old.editTool || old.forms) {
              const imageIds = IMAGE_TOOLS.map(t => t.id);
              const videoIds = VIDEO_TOOLS.map(t => t.id);

              const tpm: Record<string, string | null> = { image: null, video: null };
              if (old.toolPerMedia) {
                if (old.toolPerMedia.image && imageIds.includes(old.toolPerMedia.image)) tpm.image = old.toolPerMedia.image;
                if (old.toolPerMedia.video && videoIds.includes(old.toolPerMedia.video)) tpm.video = old.toolPerMedia.video;
              } else if (old.editTool) {
                if (imageIds.includes(old.editTool)) tpm.image = old.editTool;
                else if (videoIds.includes(old.editTool)) tpm.video = old.editTool;
              }

              let forms = FORM_DEFAULTS;
              if (old.forms) {
                forms = mergeFormsWithDefaults(old.forms);
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const vc = (forms as any).videoCreate;
                if (vc?.model === 'auto') vc.model = 'seedance2';
                const qMap: Record<string, string> = { good: 'standard', better: 'hd', best: 'cinema' };
                if (vc?.quality && qMap[vc.quality]) vc.quality = qMap[vc.quality];
              }

              useStudioFormStore.setState({
                toolPerMedia: tpm,
                forms,
                toolW: typeof old.toolW === 'number' ? old.toolW : 420,
              });
            }
          } catch { /* noop */ }
        };
      },
    },
  ),
);

export { FORM_DEFAULTS };
