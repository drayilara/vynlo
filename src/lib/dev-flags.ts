/**
 * Dev-only feature flags for testing UI states without touching the codebase.
 * Flip any flag to true, save, and hot-reload picks it up.
 *
 * ALL flags must be false before committing.
 */
export const devFlags = {
  /** Force billing state to trial_active with 50 credits */
  forceTrial: false,
  /** Force home page to show the activation CTA (no existing assets) */
  forceNoAssets: false,
} as const;
