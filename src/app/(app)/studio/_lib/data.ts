import type {
  MediaTab,
  ToolItem,
  ModelOption,
  OptionItem,
  Asset,
  RichPickerOption,
  VoiceOption,
} from './types';
import { getCreditRate, formatCreditLabel } from './credit-config';

/** Format default credit label for a model in a given tool context. */
function creditLabel(modelId: string, tool: string): string {
  const { mode, rate, surcharge } = getCreditRate(modelId, tool);
  return formatCreditLabel(mode, rate, surcharge);
}

/** Generation counter config per media type */
export const GENERATION_LIMITS: Record<string, { default: number; min: number; max: number }> = {
  image: { default: 4, min: 1, max: 10 },
  video: { default: 1, min: 1, max: 4 },
};

export const NAV_MAIN = [
  { id: 'studio', icon: 'auto_awesome', label: 'Studio', active: true },
] as const;

export const NAV_SOON = [
  { id: 'agent', icon: 'psychology', label: 'Agent' },
  { id: 'flows', icon: 'account_tree', label: 'Flows' },
] as const;

export const MEDIA_TABS: MediaTab[] = [
  { id: 'image', icon: 'image', label: 'Image' },
  { id: 'video', icon: 'movie', label: 'Video' },
];

export const IMAGE_TOOLS: ToolItem[] = [
  { id: 'create',  icon: 'auto_awesome',            title: 'Create image',   heading: 'Create from scratch',  desc: 'Turn ideas into AI-generated images.' },
  { id: 'remix',   icon: 'auto_awesome_mosaic',     title: 'Remix',          heading: 'Edit your image',      desc: 'Reimagine existing photos with AI.' },
];

export const VIDEO_TOOLS: ToolItem[] = [
  { id: 'create',   icon: 'videocam',           title: 'Create video',   heading: 'Generate a video',     desc: 'Create videos with audio.' },
  { id: 'lipsync',  icon: 'record_voice_over',  title: 'Lip sync',       heading: 'Lip sync videos',      desc: 'Sync lips to voice or audio.' },
];

export const MODELS_IMAGE: ModelOption[] = [
  { id: 'nano-banana-2',       name: 'Nano Banana 2',   sub: 'Google \u00B7 Versatile' },
  { id: 'gpt-image-2',         name: 'GPT Image 2',     sub: 'OpenAI \u00B7 Versatile' },
  { id: 'nano-banana-pro',     name: 'Nano Banana Pro', sub: 'Google \u00B7 Pro quality' },
  { id: 'ideogram-v3-quality', name: 'Ideogram V3',     sub: 'Ideogram \u00B7 Quality' },
  { id: 'gpt-image-1.5',       name: 'GPT Image 1.5',   sub: 'OpenAI \u00B7 Precise' },
];

export const MODELS_VIDEO: ModelOption[] = [
  { id: 'seedance2',    name: 'Seedance 2.0',  sub: 'ByteDance \u00B7 Multi-reference' },
  { id: 'gemini-omni',  name: 'Gemini Omni',   sub: 'Google \u00B7 Multimodal' },
  { id: 'kling3',       name: 'Kling 3.0',     sub: 'Kuaishou \u00B7 Multi-shot' },
  { id: 'veo3',         name: 'Veo 3.1',       sub: 'Google \u00B7 High fidelity + audio' },
];

/* ── Video Create: Rich model picker data ── */

export const VIDEO_MODEL_OPTIONS: RichPickerOption[] = [
  { id: 'seedance2',    name: 'Seedance 2.0',  provider: 'ByteDance', descriptor: 'Multi-reference',      credits: creditLabel('seedance2', 'video'), badge: 'Recommended' },
  { id: 'gemini-omni',  name: 'Gemini Omni',   provider: 'Google',    descriptor: 'Multimodal',           credits: creditLabel('gemini-omni', 'video'), badge: 'New' },
  { id: 'veo3',         name: 'Veo 3.1',       provider: 'Google',    descriptor: 'High fidelity + audio', credits: creditLabel('veo3', 'video') },
  { id: 'kling3',       name: 'Kling 3.0',     provider: 'Kuaishou',  descriptor: 'Multi-shot',            credits: creditLabel('kling3', 'video') },
];

/* Quality / resolution options */
export const VIDEO_QUALITY: OptionItem[] = [
  { id: 'standard', label: '480p', sub: 'Low quality · Good for drafts, cheap' },
  { id: 'hd',       label: '720p', sub: 'Standard · TikTok, Reels, Shorts' },
  { id: 'cinema',   label: '1080p', sub: 'Cinema level · YouTube' },
];

export const RATIOS_IMG: OptionItem[] = [
  { id: '1:1',  w: 18, h: 18, sub: 'Square' },
  { id: '4:5',  w: 16, h: 20, sub: 'Portrait' },
  { id: '9:16', w: 12, h: 20, sub: 'Story' },
  { id: '16:9', w: 22, h: 12, sub: 'Landscape' },
];


/* ── Lip Sync ── */

export const MODELS_LIPSYNC: RichPickerOption[] = [
  { id: 'seedance2',     name: 'Seedance 2.0',    provider: 'ByteDance',  descriptor: 'Film-grade lip sync',          credits: creditLabel('seedance2', 'lipsync'), badge: 'Recommended' },
  { id: 'omnihuman1.5',  name: 'OmniHuman 1.5',   provider: 'ByteDance',  descriptor: 'Audio-aware digital human',    credits: creditLabel('omnihuman1.5', 'lipsync') },
  { id: 'heygen',        name: 'Vynlo 1.0',       provider: 'Vynlo',      descriptor: 'Up to 30 min video',           credits: creditLabel('heygen', 'lipsync') },
];

export const LIPSYNC_RATIOS: { value: string; label: string }[] = [
  { value: '16:9',  label: 'Landscape (16:9)' },
  { value: '9:16',  label: 'Portrait (9:16)' },
  { value: '1:1',   label: 'Square (1:1)' },
  { value: '4:3',   label: 'Standard (4:3)' },
  { value: '3:4',   label: 'Tall (3:4)' },
  { value: '21:9',  label: 'Ultrawide (21:9)' },
];

export const LIPSYNC_QUALITY: { value: string; label: string }[] = [
  { value: '480p',  label: 'Draft' },
  { value: '720p',  label: 'Standard' },
  { value: '1080p', label: 'HD' },
];

export const LIPSYNC_DURATIONS: OptionItem[] = [
  { id: '5',  label: '5s',  sub: 'Short' },
  { id: '8',  label: '8s',  sub: 'Medium' },
  { id: '10', label: '10s', sub: 'Standard' },
  { id: '15', label: '15s', sub: 'Long' },
];

export const HEYGEN_RATIOS: { value: string; label: string }[] = [
  { value: '16:9',  label: 'Landscape (16:9)' },
  { value: '9:16',  label: 'Portrait (9:16)' },
];

export const HEYGEN_RESOLUTIONS: { value: string; label: string }[] = [
  { value: '720p',  label: 'Standard (720p)' },
  { value: '1080p', label: 'HD (1080p)' },
  { value: '4k',    label: 'Ultra HD (4K)' },
];

export const POPULAR_VOICES: VoiceOption[] = [
  { id: 'v-aria',     name: 'Aria',     gender: 'female', age: 'young',  accent: 'American',  category: 'popular' },
  { id: 'v-roger',    name: 'Roger',    gender: 'male',   age: 'middle', accent: 'American',  category: 'popular' },
  { id: 'v-sarah',    name: 'Sarah',    gender: 'female', age: 'young',  accent: 'American',  category: 'popular' },
  { id: 'v-charlie',  name: 'Charlie',  gender: 'male',   age: 'young',  accent: 'Australian', category: 'popular' },
  { id: 'v-laura',    name: 'Laura',    gender: 'female', age: 'middle', accent: 'British',   category: 'popular' },
  { id: 'v-george',   name: 'George',   gender: 'male',   age: 'middle', accent: 'British',   category: 'popular' },
  { id: 'v-lily',     name: 'Lily',     gender: 'female', age: 'young',  accent: 'British',   category: 'popular' },
  { id: 'v-marcus',   name: 'Marcus',   gender: 'male',   age: 'old',    accent: 'American',  category: 'popular' },
  { id: 'v-freya',    name: 'Freya',    gender: 'female', age: 'young',  accent: 'American',  category: 'popular' },
  { id: 'v-daniel',   name: 'Daniel',   gender: 'male',   age: 'young',  accent: 'British',   category: 'popular' },
  { id: 'v-jessica',  name: 'Jessica',  gender: 'female', age: 'middle', accent: 'American',  category: 'popular' },
  { id: 'v-thomas',   name: 'Thomas',   gender: 'male',   age: 'middle', accent: 'American',  category: 'popular' },
];


