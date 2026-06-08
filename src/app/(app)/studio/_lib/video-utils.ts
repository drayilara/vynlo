import type { VideoCreateState, VideoInputMode, VideoModel, UploadedImage, OptionItem } from './types';

/* ── Centralized model capability config ── */

interface ImageConstraints {
  formats: string;
  maxSizeMB: number;
}

interface ModelCapability {
  ratios: OptionItem[];
  durations: OptionItem[];
  defaultDuration: number;
  durationFixed: boolean;
  maxImages: number;
  multiRef: boolean;
  /** When false, model only accepts reference images (no first/last frame). Default true. */
  framesSupported?: boolean;
  qualityDisabled: string[];
  draftQualityDisabled: string[];
  hasDraftMode: boolean;
  imageConstraints: ImageConstraints;
  qualityLabels?: Record<string, string>;
}

const RATIOS_VEO: OptionItem[] = [
  { id: '9:16', w: 12, h: 20, sub: 'Portrait' },
  { id: '16:9', w: 22, h: 12, sub: 'Landscape' },
];

const RATIOS_KLING: OptionItem[] = [
  { id: '9:16', w: 12, h: 20, sub: 'Portrait' },
  { id: '16:9', w: 22, h: 12, sub: 'Landscape' },
  { id: '1:1',  w: 18, h: 18, sub: 'Square' },
];

const RATIOS_SEEDANCE: OptionItem[] = [
  { id: '9:16', w: 12, h: 20, sub: 'Portrait' },
  { id: '16:9', w: 22, h: 12, sub: 'Landscape' },
  { id: '1:1',  w: 18, h: 18, sub: 'Square' },
  { id: '4:3',  w: 20, h: 15, sub: 'Standard' },
  { id: '3:4',  w: 15, h: 20, sub: 'Tall' },
  { id: '21:9', w: 24, h: 10, sub: 'Cinematic' },
];

const DURATIONS_KLING: OptionItem[] = [
  { id: '3',  label: '3s' },
  { id: '5',  label: '5s' },
  { id: '10', label: '10s' },
  { id: '15', label: '15s' },
];

const DURATIONS_SEEDANCE: OptionItem[] = [
  { id: '4',  label: '4s' },
  { id: '8',  label: '8s' },
  { id: '12', label: '12s' },
  { id: '15', label: '15s' },
];

const DURATIONS_VEO: OptionItem[] = [
  { id: '8', label: '8s' },
];

const RATIOS_GEMINI: OptionItem[] = [
  { id: '16:9', w: 22, h: 12, sub: 'Landscape' },
  { id: '9:16', w: 12, h: 20, sub: 'Portrait' },
];

const DURATIONS_GEMINI: OptionItem[] = [
  { id: '4',  label: '4s' },
  { id: '6',  label: '6s' },
  { id: '8',  label: '8s' },
  { id: '10', label: '10s' },
];

export const MODEL_CAPS: Record<VideoModel, ModelCapability> = {
  veo3: {
    ratios: RATIOS_VEO,
    durations: DURATIONS_VEO,
    defaultDuration: 8,
    durationFixed: true,
    maxImages: 2,
    multiRef: false,
    qualityDisabled: [],
    draftQualityDisabled: [],
    hasDraftMode: true,
    imageConstraints: { formats: 'JPG, PNG', maxSizeMB: 10 },
  },
  kling3: {
    ratios: RATIOS_KLING,
    durations: DURATIONS_KLING,
    defaultDuration: 5,
    durationFixed: false,
    maxImages: 2,
    multiRef: false,
    qualityDisabled: ['cinema'],
    draftQualityDisabled: [],
    hasDraftMode: false,
    imageConstraints: { formats: 'JPG, PNG', maxSizeMB: 10 },
  },
  seedance2: {
    ratios: RATIOS_SEEDANCE,
    durations: DURATIONS_SEEDANCE,
    defaultDuration: 8,
    durationFixed: false,
    maxImages: 9,
    multiRef: true,
    qualityDisabled: [],
    draftQualityDisabled: ['cinema'],
    hasDraftMode: true,
    imageConstraints: { formats: 'JPEG, PNG, WEBP', maxSizeMB: 30 },
  },
  'gemini-omni': {
    ratios: RATIOS_GEMINI,
    durations: DURATIONS_GEMINI,
    defaultDuration: 8,
    durationFixed: false,
    maxImages: 7,
    multiRef: true,
    framesSupported: false,
    qualityDisabled: [],
    draftQualityDisabled: [],
    hasDraftMode: false,
    imageConstraints: { formats: 'JPG, PNG, WEBP', maxSizeMB: 20 },
    qualityLabels: { standard: '720p', hd: '1080p', cinema: '4K' },
  },
};

/* ── Helpers that read from MODEL_CAPS ── */

export function getModelCaps(model: string): ModelCapability {
  return MODEL_CAPS[model as VideoModel] ?? MODEL_CAPS.seedance2;
}

/** Filter to only images that have been filled (non-empty URL) */
export function filledImages(images: UploadedImage[]): UploadedImage[] {
  return images.filter(i => !!i.url);
}

/**
 * Pure pipe-in placement policy: where a single asset lands when added to the
 * Create-video form. Mirrors the frames-vs-refs semantics — fill first frame,
 * then last frame, then (for multi-ref models) flip to refs mode and keep
 * accumulating up to the model cap. Returns a form patch or a cap-rejection error.
 */
export function addVideoImage(
  current: Pick<VideoCreateState, 'images' | 'imageMode' | 'model'>,
  img: UploadedImage,
): { images: UploadedImage[]; imageMode?: VideoCreateState['imageMode'] } | { error: string } {
  const caps = getModelCaps(current.model);
  const images = current.images ?? [];
  const filled = filledImages(images);
  const capMsg = `${VIDEO_MODEL_NAMES[current.model as VideoModel] ?? 'This model'} supports up to ${caps.maxImages} image${caps.maxImages === 1 ? '' : 's'}.`;
  const framesActive = current.imageMode === 'frames' && caps.framesSupported !== false;

  const setSlot = (slot: number): UploadedImage[] => {
    const existing = images.find(i => i.slot === slot);
    return existing
      ? images.map(i => i.slot === slot ? { ...i, url: img.url, name: img.name, coverUrl: img.coverUrl } : i)
      : [...images, { ...img, slot }];
  };

  if (filled.length >= caps.maxImages) return { error: capMsg };

  if (framesActive) {
    const frame0 = images.find(i => i.slot === 0);
    const frame1 = images.find(i => i.slot === 1);
    if (!frame0?.url) return { images: setSlot(0) };
    if (!frame1?.url) return { images: setSlot(1) };
    if (caps.multiRef) {
      const reindexed = filled.map((im, idx) => ({ ...im, slot: idx }));
      return { imageMode: 'refs', images: [...reindexed, { ...img, slot: reindexed.length }] };
    }
    return { error: capMsg };
  }

  return { images: [...images, { ...img, slot: images.length }] };
}

/* ── Derive input mode from uploaded images ── */

export function deriveInputMode(images: UploadedImage[]): VideoInputMode {
  const filled = filledImages(images);
  if (filled.length === 0) return 'TEXT_ONLY';
  if (filled.length === 1) return 'SINGLE_FRAME';
  if (filled.length === 2) return 'FIRST_LAST';
  return 'MULTI_REF';
}

/**
 * Clamp form values to match model capabilities.
 * Returns a patch object with only the fields that need changing, or null if nothing needs fixing.
 */
export function clampToModel(state: VideoCreateState): Partial<VideoCreateState> | null {
  const caps = MODEL_CAPS[state.model as VideoModel] ?? MODEL_CAPS.seedance2;
  const patch: Partial<VideoCreateState> = {};
  let changed = false;

  // Clamp aspect ratio
  const validRatios = caps.ratios.map(r => r.id);
  if (!validRatios.includes(state.aspectRatio)) {
    patch.aspectRatio = validRatios[0];
    changed = true;
  }

  // Clamp quality
  if (caps.qualityDisabled.includes(state.quality)) {
    patch.quality = 'standard';
    changed = true;
  }

  // Reset duration to model default when current value isn't in the new model's options
  const validDurationIds = caps.durations.map(d => d.id);
  if (!validDurationIds.includes(String(state.duration))) {
    patch.duration = caps.defaultDuration;
    changed = true;
  }

  // Turn off draft mode if model doesn't support it
  if (state.draftMode && !caps.hasDraftMode) {
    patch.draftMode = false;
    changed = true;
  }

  // Clamp image mode to 'frames' if model doesn't support refs
  if (state.imageMode === 'refs' && !caps.multiRef) {
    patch.imageMode = 'frames';
    // Keep only first 2 images, reindex as frame slots
    const filled = state.images.filter(i => !!i.url).slice(0, 2);
    patch.images = filled.map((img, idx) => ({ ...img, slot: idx }));
    changed = true;
  }

  // Force refs mode if model doesn't support first/last frame
  if (state.imageMode === 'frames' && caps.framesSupported === false) {
    patch.imageMode = 'refs';
    // Preserve existing images, reindex as ref slots
    const filled = state.images.filter(i => !!i.url);
    patch.images = filled.map((img, idx) => ({ ...img, slot: idx }));
    changed = true;
  }

  return changed ? patch : null;
}

/* ── Validation (Section 8 of spec) ── */

export interface ValidationError {
  field: string;
  message: string;
}

export function validateVideoForm(state: VideoCreateState): ValidationError[] {
  const errors: ValidationError[] = [];
  const filled = filledImages(state.images);

  if (state.prompt.length < 3) {
    errors.push({ field: 'prompt', message: 'Please write a prompt before generating' });
  }

  const caps = MODEL_CAPS[state.model];
  if (filled.length > caps.maxImages) {
    errors.push({ field: 'images', message: `${VIDEO_MODEL_NAMES[state.model]} supports up to ${caps.maxImages} images.` });
  }

  return errors;
}

export const VIDEO_MODEL_NAMES: Record<VideoModel, string> = {
  veo3: 'Veo 3.1',
  kling3: 'Kling 3.0',
  seedance2: 'Seedance 2.0',
  'gemini-omni': 'Gemini Omni',
};
