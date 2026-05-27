/**
 * Central credit pricing config.
 * Single source of truth for all model credit costs.
 *
 * To add a new model: add an entry to CREDIT_TABLE.
 * To change pricing: update the entry here — all UI and backend consumers derive from this.
 */

export type PricingMode = 'flat' | 'per_second';

interface CreditEntry {
  mode: PricingMode;
  /** Flat cost or default per-second rate */
  base: number;
  /** Resolution/quality key → credit override */
  byResolution?: Record<string, number>;
  /** Draft mode: flat override (number) or per-resolution overrides (Record) */
  draft?: number | Record<string, number>;
  /** Flat surcharge added to the final cost. Scalar or per-resolution/quality record. */
  surcharge?: number | Record<string, number>;
  /** At-cost pricing for first video (trial users only) */
  firstVideo?: number | Record<string, number>;
  /** At-cost pricing for first video in draft mode */
  firstVideoDraft?: number | Record<string, number>;
}

/**
 * Keyed by modelId (image models, single-tool lip sync models)
 * or `${modelId}.${tool}` when a model has different pricing per tool
 * (e.g. seedance2.video vs seedance2.lipsync).
 */
export const CREDIT_TABLE: Record<string, CreditEntry> = {
  // ── Image (flat per generation) ──
  'nano-banana-2':       { mode: 'flat', base: 2, byResolution: { '1K': 2, '2K': 3, '4K': 5 } },
  'nano-banana-pro':     { mode: 'flat', base: 5, byResolution: { '1K': 5, '2K': 5, '4K': 6 } },
  'gpt-image-2':         { mode: 'flat', base: 2, byResolution: { '1K': 2, '2K': 3, '4K': 4 } },
  'gpt-image-1.5':       { mode: 'flat', base: 7, byResolution: { high: 7, medium: 3, low: 2 } },
  'ideogram-v3-quality': { mode: 'flat', base: 5 },

  // ── Video Create (per-second, varies by quality/resolution) ──
  'seedance2.video':     { mode: 'per_second', base: 9,
                           byResolution: { '480p': 4, '720p': 9, '1080p': 21 },
                           draft: { '480p': 4, '720p': 7 },
                           firstVideo: { '480p': 1, '720p': 3, '1080p': 6 },
                           firstVideoDraft: { '480p': 1, '720p': 2 } },
  'kling3.video':        { mode: 'per_second', base: 4,
                           byResolution: { standard: 4, cinema: 6 },
                           firstVideo: { standard: 1, cinema: 2 } },
  'veo3.video':          { mode: 'flat', base: 80, draft: 16,
                           firstVideo: 20, firstVideoDraft: 4 },
  'gemini-omni.video':   { mode: 'per_second', base: 3,
                           surcharge: { standard: 6, hd: 6, cinema: 30 } },

  // ── Lip Sync (per-second + 1 credit surcharge for potential TTS/audio generation) ──
  'seedance2.lipsync':   { mode: 'per_second', base: 9,
                           byResolution: { '480p': 4, '720p': 9, '1080p': 21 },
                           draft: { '480p': 4, '720p': 7 },
                           firstVideo: { '480p': 1, '720p': 3, '1080p': 6 },
                           firstVideoDraft: { '480p': 1, '720p': 2 }, surcharge: 1 },
  'omnihuman1.5':        { mode: 'per_second', base: 7,
                           firstVideo: 2, surcharge: 1 },
  'heygen':              { mode: 'per_second', base: 2,
                           byResolution: { '720p': 2, '1080p': 2, '4k': 3 },
                           firstVideo: { '720p': 1, '1080p': 1, '4k': 1 }, surcharge: 1 },
};

// ── Lookup helpers ──

function getEntry(modelId: string, tool: string): CreditEntry | undefined {
  // Try tool-specific key first, then bare model ID
  return CREDIT_TABLE[`${modelId}.${tool}`] ?? CREDIT_TABLE[modelId];
}

/**
 * Maps video quality names to resolution keys used in CREDIT_TABLE.
 * Video create uses 'standard'/'hd'/'cinema' but Seedance pricing is keyed by '480p'/'720p'/'1080p'.
 */
const QUALITY_TO_RESOLUTION: Record<string, string> = {
  standard: '480p',
  hd: '720p',
  cinema: '1080p',
};

/**
 * Returns candidate keys to look up in byResolution, in priority order.
 * Video create uses quality names ('standard'/'hd'/'cinema') while some entries
 * key byResolution with resolution values ('480p'/'720p'/'1080p') and others
 * with quality names directly.
 */
function getResolutionKeys(opts: { resolution?: string; quality?: string }): string[] {
  const keys: string[] = [];
  if (opts.resolution) keys.push(opts.resolution);
  if (opts.quality) {
    keys.push(opts.quality);
    const mapped = QUALITY_TO_RESOLUTION[opts.quality];
    if (mapped) keys.push(mapped);
  }
  return keys;
}

/** Resolve surcharge: scalar pass-through, record lookup by resolution/quality keys. */
function resolveSurcharge(raw: number | Record<string, number> | undefined, keys: string[]): number {
  if (raw == null) return 0;
  if (typeof raw === 'number') return raw;
  for (const k of keys) {
    if (raw[k] != null) return raw[k];
  }
  return 0;
}

// ── Public API ──

export interface CreditRate {
  mode: PricingMode;
  rate: number;
  surcharge: number;
}

/**
 * Returns the credit rate for a model + tool + options combo.
 * For flat models, `rate` is the total cost. For per_second, `rate` is cost per second.
 */
export function getCreditRate(
  modelId: string,
  tool: string,
  opts: { resolution?: string; quality?: string; draft?: boolean; firstVideo?: boolean } = {},
): CreditRate {
  const entry = getEntry(modelId, tool);
  if (!entry) return { mode: 'flat', rate: 0, surcharge: 0 };

  const keys = getResolutionKeys(opts);
  const s = resolveSurcharge(entry.surcharge, keys);

  // First video + draft mode (at-cost draft rate for trial users)
  if (opts.firstVideo && opts.draft && entry.firstVideoDraft != null) {
    if (typeof entry.firstVideoDraft === 'number') {
      return { mode: entry.mode, rate: entry.firstVideoDraft, surcharge: s };
    }
    for (const k of keys) {
      if (entry.firstVideoDraft[k] != null) return { mode: entry.mode, rate: entry.firstVideoDraft[k], surcharge: s };
    }
    const first = Object.values(entry.firstVideoDraft)[0];
    if (first != null) return { mode: entry.mode, rate: first, surcharge: s };
  }

  // First video (at-cost rate for trial users)
  if (opts.firstVideo && entry.firstVideo != null) {
    if (typeof entry.firstVideo === 'number') {
      return { mode: entry.mode, rate: entry.firstVideo, surcharge: s };
    }
    for (const k of keys) {
      if (entry.firstVideo[k] != null) return { mode: entry.mode, rate: entry.firstVideo[k], surcharge: s };
    }
    const first = Object.values(entry.firstVideo)[0];
    if (first != null) return { mode: entry.mode, rate: first, surcharge: s };
  }

  // Draft mode
  if (opts.draft && entry.draft != null) {
    if (typeof entry.draft === 'number') {
      return { mode: entry.mode, rate: entry.draft, surcharge: s };
    }
    for (const k of keys) {
      if (entry.draft[k] != null) return { mode: entry.mode, rate: entry.draft[k], surcharge: s };
    }
    // Draft exists but no matching resolution — fall through to first draft value
    const firstDraft = Object.values(entry.draft)[0];
    if (firstDraft != null) return { mode: entry.mode, rate: firstDraft, surcharge: s };
  }

  // Resolution/quality override
  if (entry.byResolution) {
    for (const k of keys) {
      if (entry.byResolution[k] != null) return { mode: entry.mode, rate: entry.byResolution[k], surcharge: s };
    }
  }

  return { mode: entry.mode, rate: entry.base, surcharge: s };
}

/**
 * Returns the total credit cost for a job.
 * For flat models, returns the flat rate.
 * For per_second models, multiplies rate × duration (returns just the rate if no duration).
 */
export function getCreditCost(
  modelId: string,
  tool: string,
  opts: { resolution?: string; quality?: string; draft?: boolean; duration?: number; firstVideo?: boolean } = {},
): number {
  const entry = getEntry(modelId, tool);
  const keys = getResolutionKeys(opts);
  const surcharge = resolveSurcharge(entry?.surcharge, keys);
  const { mode, rate } = getCreditRate(modelId, tool, opts);
  if (mode === 'per_second' && opts.duration) {
    return Math.round(rate * opts.duration) + surcharge;
  }
  return rate + surcharge;
}

/**
 * Formats the credit rate for display in UI (CTA button, model picker cards).
 * Returns "5" for flat, "9/s +1" for per_second with surcharge.
 */
export function formatCreditLabel(mode: PricingMode, rate: number, surcharge = 0): string {
  if (mode === 'per_second') return `${rate} credits/s`;
  return `${rate + surcharge} credits`;
}
