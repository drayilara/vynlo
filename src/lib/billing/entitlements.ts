// Single source of truth for what the free trial can access.
// Imported by the server gate AND client forms — keep it pure (no server deps).

export const FREE_TRIAL_CREDITS = 20

export const FREE_TRIAL_MODEL_IDS = ['nano-banana-2', 'nano-banana-pro'] as const

// Jobs arrive at the API carrying VENDOR model ids (see getVendorModelId in
// payload-builders.ts). Normalize back to internal ids before checking the
// allowlist. Unknown ids fall through unmapped and are denied by default.
const VENDOR_TO_INTERNAL: Record<string, string> = {
  'nano-banana-2': 'nano-banana-2',
  'nano-banana-pro': 'nano-banana-pro',
  'gpt-image-2-text-to-image': 'gpt-image-2',
  'openai/gpt-image-1.5': 'gpt-image-1.5',
  'ideogram-ai/ideogram-v3-quality': 'ideogram-v3-quality',
  'bytedance/seedance-2': 'seedance2',
  'bytedance/omni-human-1.5': 'omnihuman1.5',
  'kling-3.0/video': 'kling3',
  'veo3': 'veo3',
  'gemini-omni-video': 'gemini-omni',
  'heygen': 'heygen',
}

export function normalizeModelId(modelId: string): string {
  return VENDOR_TO_INTERNAL[modelId] ?? modelId
}

export function isModelAllowedForFreeTrial(modelId: string): boolean {
  return (FREE_TRIAL_MODEL_IDS as readonly string[]).includes(normalizeModelId(modelId))
}

export class ModelLockedError extends Error {
  constructor(message = "This model isn't available on the free trial") {
    super(message)
    this.name = 'ModelLockedError'
  }
}
