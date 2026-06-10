export interface Asset {
  id: string;
  src: string;
  coverSrc?: string;
  kind: 'image' | 'video';
  model?: string;
  ratio?: string;
  duration?: string | number | null;
  prompt?: string;
  name?: string;
  creditCost?: number;
  origin?: 'history' | 'upload' | 'project';
  createdAt?: string;
  _id?: string;
  size?: string;
  when?: string;
  _raw?: UploadItem;
  _day?: string;
  _i?: number;
  _navProject?: string;
}

export interface UploadItem {
  id: string;
  name: string;
  src: string;
  size: string;
  when: string;
}

export interface HistoryGroup {
  day: string;
  items: Asset[];
}

export interface AssetResult {
  src: string;
  coverSrc?: string;
  kind: 'image' | 'video';
  model?: string;
  ratio?: string;
  duration?: string;
}

export interface OutputState {
  status: 'empty' | 'generating' | 'done' | 'failed';
  progress: number;
  result: AssetResult | null;
  label?: string;
  prompt?: string;
}

export interface Filters {
  dateId: string;
  customDateFrom: string;
  customDateTo: string;
  typeId: string;
  modelId: string;
}

export interface OptionItem {
  id: string;
  label?: string;
  name?: string;
  sub?: string;
  icon?: string;
  w?: number;
  h?: number;
}

export interface ToolItem {
  id: string;
  icon: string;
  title: string;
  heading: string;
  desc: string;
  label?: string;
  badge?: string;
}

export interface MediaTab {
  id: string;
  icon: string;
  label: string;
}

export interface ModelOption {
  id: string;
  name: string;
  sub: string;
}

export interface ProjectItem {
  project_id: string;
  project_name: string;
  count: number;
  thumbs?: string[];
}

export interface TemplateItem {
  id: string;
  name: string;
  kind: 'image' | 'video';
  badge: string | null;
  desc: string;
}

export interface RecentItem {
  id: string;
  name: string;
  count: number;
  when: string;
}

export interface ToolRoute {
  media: string;
  editTool: string;
  formKey: string;
  field: string;
  label: string;
  icon: string;
  accepts: ('image' | 'video')[];
}

/* ── Config-driven control types ── */

export interface SelectControlOption { value: string; label: string; sub?: string }
export interface SelectControl { label: string; type: 'select'; default: string; options: SelectControlOption[] }
export interface SliderControl { label: string; type: 'slider'; default: number; min: number; max: number; step?: number }
export interface ToggleControl { label: string; type: 'toggle'; default: boolean; hint?: string }
export type Control = SelectControl | SliderControl | ToggleControl;

export interface InputConfig {
  type: 'image_upload' | 'audio_upload';
  label: string;
  min: number;
  max: number;
  max_size_mb: number;
  accept: string[];
}

export interface CapabilityConfig {
  inputs?: InputConfig[];
  controls: Record<string, Control>;
  prompt_limits?: { max_chars?: number };
}

export interface ModelDef {
  id: string;
  display_name: string;
  sub: string;
  status: 'active' | 'inactive';
  capability_ids: string[];
  config: Record<string, CapabilityConfig>;
  defaults: Record<string, Record<string, string | number | boolean>>;
}

/* ── Form states ── */

export interface ImageCreateState {
  prompt: string;
  model: string;
  controls: Record<string, string | number | boolean>;
}


export type AudioMode = 'tts' | 'upload' | 'record' | 'voice_changer';
export type LipSyncModel = 'seedance2' | 'omnihuman1.5' | 'heygen';

export interface VoiceOption {
  id: string;
  name: string;
  gender: 'male' | 'female' | 'neutral';
  age: 'young' | 'middle' | 'old';
  accent?: string;
  previewUrl?: string;
  category: 'popular' | 'enhanced';
}

export interface AudioConfig {
  mode: AudioMode;
  audioUrl: string;
  voiceId?: string;
  voiceName?: string;
  script?: string;
  duration?: number;
}

export interface LipSyncState {
  actor: string | null;
  audioConfig: AudioConfig | null;
  /* Model */
  model: LipSyncModel;
  /* Generation params */
  prompt: string;
  aspectRatio: string;
  resolution: string;
  duration: number;
  draftMode: boolean;
}

export interface RemixState {
  prompt: string;
  model: string;
  sources: string[];
  controls: Record<string, string | number | boolean>;
}


export type VideoInputMode = 'TEXT_ONLY' | 'SINGLE_FRAME' | 'FIRST_LAST' | 'MULTI_REF';
export type VideoModel = 'veo3' | 'kling3' | 'seedance2' | 'gemini-omni';
export type VideoQuality = 'standard' | 'hd' | 'cinema';

export interface UploadedImage {
  url: string;
  coverUrl?: string;
  name?: string;
  slot: number;
  /** Byte size of the locally-selected file, when known. Used for a generate-time model-cap recheck. */
  sizeBytes?: number;
}

export type ImageMode = 'frames' | 'refs';

export interface VideoCreateState {
  prompt: string;
  images: UploadedImage[];
  imageMode: ImageMode;
  model: VideoModel;
  aspectRatio: string;
  duration: number;
  quality: VideoQuality;
  draftMode: boolean;
  generateAudio: boolean;
}

export interface RichPickerOption {
  id: string;
  name: string;
  provider: string;
  descriptor: string;
  credits: string;
  badge?: string;
  locked?: boolean;
}

export interface AssetPayload {
  id: string;
  src: string;
  kind?: 'image' | 'video' | 'audio';
  name?: string;
  coverSrc?: string;
  /** Byte size when the payload came from a local file selection. */
  sizeBytes?: number;
}

export interface FormsState {
  imageCreate: ImageCreateState;
  videoCreate: VideoCreateState;
  lipsync: LipSyncState;
  remix: RemixState;
}
