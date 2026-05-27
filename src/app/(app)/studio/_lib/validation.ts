/**
 * Central payload validation module.
 *
 * Each model has a set of rules derived from vendor API docs.
 * `validate()` checks a submission against those rules and returns
 * human-readable error messages (empty array = valid).
 *
 * To add a new model: add an entry to MODEL_RULES.
 */

// ── Rule types ──────────────────────────────────────────────────

interface PromptRules {
  required?: boolean;
  minLength?: number;
  maxLength?: number;
}

interface ImageRules {
  required?: boolean;
  minCount?: number;
  maxCount?: number;
}

interface AudioRules {
  required?: boolean;
  minDuration?: number;
  maxDuration?: number;
}

export interface ModelRules {
  prompt?: PromptRules;
  image?: ImageRules;
  audio?: AudioRules;
}

// ── Per-model rule registry ─────────────────────────────────────

export const MODEL_RULES: Record<string, ModelRules> = {
  'nano-banana-2': {
    prompt: { required: true, maxLength: 20000 },
  },
  'nano-banana-pro': {
    prompt: { required: true, maxLength: 10000 },
  },
  'gpt-image-2': {
    prompt: { required: true, minLength: 1, maxLength: 20000 },
  },
  'ideogram-v3-quality': {
    prompt: { required: true },
  },
  'gpt-image-1.5': {
    prompt: { required: true },
  },
  'seedance2': {
    prompt: { required: true, minLength: 3, maxLength: 20000 },
    audio: { minDuration: 2, maxDuration: 15 },
  },
  'kling3': {
    prompt: { maxLength: 2500 },
  },
  'veo3': {
    prompt: { required: true },
  },
  'gemini-omni': {
    prompt: { required: true, maxLength: 20000 },
    image: { maxCount: 7 },
  },
  'omnihuman1.5': {
    image: { required: true },
    audio: { required: true, maxDuration: 35 },
  },
  'heygen': {
    image: { required: true },
    audio: { required: true, maxDuration: 600 },
  },
};

// ── Validation input ────────────────────────────────────────────

export interface ValidationInput {
  tool: string;
  modelId: string;
  prompt: string;
  images?: string[];
  audio?: { url: string; duration?: number } | null;
  controls?: Record<string, string | number | boolean>;
}

// ── Validate ────────────────────────────────────────────────────

export function validate(input: ValidationInput): string[] {
  const errors: string[] = [];
  const rules = MODEL_RULES[input.modelId];

  // Tool-level requirements (independent of model)
  if (input.tool === 'video.lipsync') {
    if (!input.images?.length) {
      errors.push('Avatar image is required');
    }
    if (!input.audio?.url) {
      errors.push('Audio is required');
    }
  }

  // GPT Image 2: 1:1 aspect ratio cannot use 4K, auto aspect ratio forces 1K
  if (input.modelId === 'gpt-image-2' && input.controls) {
    const ratio = input.controls.aspect_ratio as string;
    const res = input.controls.resolution as string;
    if (ratio === '1:1' && res === '4K') {
      errors.push('GPT Image 2 does not support 4K at 1:1 aspect ratio');
    }
    if ((!ratio || ratio === 'auto') && res && res !== '1K') {
      errors.push('GPT Image 2 only supports 1K resolution with auto aspect ratio');
    }
  }

  if (!rules) return errors;

  // Prompt
  const pr = rules.prompt;
  if (pr) {
    const len = input.prompt.trim().length;
    if (pr.required && len === 0) {
      errors.push('Prompt is required');
    } else if (len > 0) {
      if (pr.minLength && len < pr.minLength) {
        errors.push(`Prompt must be at least ${pr.minLength} characters`);
      }
      if (pr.maxLength && len > pr.maxLength) {
        errors.push(`Prompt must be ${pr.maxLength.toLocaleString()} characters or fewer`);
      }
    }
  }

  // Image
  const ir = rules.image;
  if (ir) {
    const count = input.images?.length ?? 0;
    if (ir.required && count === 0) {
      errors.push('At least one image is required');
    }
    if (ir.minCount && count < ir.minCount) {
      errors.push(`At least ${ir.minCount} image(s) required`);
    }
    if (ir.maxCount && count > ir.maxCount) {
      errors.push(`Maximum ${ir.maxCount} images allowed`);
    }
  }

  // Audio
  const ar = rules.audio;
  if (ar && input.audio?.url) {
    const dur = input.audio.duration ?? 0;
    if (ar.minDuration && dur > 0 && dur < ar.minDuration) {
      errors.push(`Audio must be at least ${ar.minDuration} seconds`);
    }
    if (ar.maxDuration && dur > ar.maxDuration) {
      const label = ar.maxDuration >= 60 ? `${Math.round(ar.maxDuration / 60)} minutes` : `${ar.maxDuration} seconds`;
      errors.push(`Audio must be ${label} or shorter`);
    }
  } else if (ar?.required && !input.audio?.url) {
    errors.push('Audio is required');
  }

  return errors;
}
