import type {
  ImageCreateState,
  VideoCreateState,
  LipSyncState,
  RemixState,
} from './types';
import { uploadMedia } from './upload-media';
import { resolveImageModel } from './model-config';

/**
 * Vendor model ID mapping. Our internal IDs → what the vendor API expects.
 */
const VENDOR_MODEL_ID: Record<string, string> = {
  'nano-banana-2': 'nano-banana-2',
  'nano-banana-pro': 'nano-banana-pro',
  'ideogram-v3-quality': 'ideogram-ai/ideogram-v3-quality',
  'gpt-image-2': 'gpt-image-2-text-to-image',
  'gpt-image-1.5': 'openai/gpt-image-1.5',
  'seedance2': 'bytedance/seedance-2',
  'omnihuman1.5': 'bytedance/omni-human-1.5',
  'kling3': 'kling-3.0/video',
  'veo3': 'veo3',
  'gemini-omni': 'gemini-omni-video',
  'heygen': 'heygen',
};

export function getVendorModelId(modelId: string): string {
  return VENDOR_MODEL_ID[modelId] || modelId;
}

/** Reverse lookup: vendor model ID → internal model ID. */
const VENDOR_TO_INTERNAL: Record<string, string> = Object.fromEntries(
  Object.entries(VENDOR_MODEL_ID).map(([k, v]) => [v, k]),
);

export function getInternalModelId(vendorModelId: string): string {
  return VENDOR_TO_INTERNAL[vendorModelId] || vendorModelId;
}

/** Reverse lookup: vendor model ID → human-readable display name. */
const VENDOR_TO_DISPLAY: Record<string, string> = (() => {
  const map: Record<string, string> = {};
  const names: Record<string, string> = {
    'nano-banana-2': 'Nano Banana 2',
    'nano-banana-pro': 'Nano Banana Pro',
    'ideogram-v3-quality': 'Ideogram V3',
    'gpt-image-2': 'GPT Image 2',
    'gpt-image-1.5': 'GPT Image 1.5',
    'seedance2': 'Seedance 2.0',
    'omnihuman1.5': 'OmniHuman 1.5',
    'kling3': 'Kling 3.0',
    'veo3': 'Veo 3.1',
    'gemini-omni': 'Gemini Omni',
    'heygen': 'Vynlo 1.0',
  };
  for (const [internalId, vendorId] of Object.entries(VENDOR_MODEL_ID)) {
    map[vendorId] = names[internalId] ?? internalId;
  }
  return map;
})();

export function getModelDisplayName(vendorModelId: string): string {
  return VENDOR_TO_DISPLAY[vendorModelId] ?? vendorModelId;
}

/** Maps internal model IDs to their vendor. Single source of truth. */
export const MODEL_VENDOR: Record<string, 'kie' | 'replicate' | 'heygen'> = {
  'nano-banana-2': 'kie',
  'nano-banana-pro': 'kie',
  'ideogram-v3-quality': 'replicate',
  'gpt-image-2': 'kie',
  'gpt-image-1.5': 'replicate',
  'seedance2': 'kie',
  'omnihuman1.5': 'replicate',
  'kling3': 'kie',
  'veo3': 'kie',
  'gemini-omni': 'kie',
  'heygen': 'heygen',
};

// ── Image Create ──

export function buildImageCreatePayload(modelId: string, form: ImageCreateState): Record<string, unknown> {
  const vendorModel = getVendorModelId(modelId);

  if (modelId === 'nano-banana-2' || modelId === 'nano-banana-pro') {
    return {
      model: vendorModel,
      input: {
        prompt: form.prompt,
        aspect_ratio: form.controls.aspect_ratio,
        resolution: form.controls.resolution,
        output_format: 'png',
      },
    };
  }

  if (modelId === 'gpt-image-2') {
    return {
      model: vendorModel,
      input: {
        prompt: form.prompt,
        aspect_ratio: form.controls.aspect_ratio || '9:16',
        resolution: form.controls.resolution || '1K',
        nsfw_checker: false,
      },
    };
  }

  if (modelId === 'ideogram-v3-quality') {
    return {
      input: {
        prompt: form.prompt,
        aspect_ratio: form.controls.aspect_ratio || '1:1',
        style_type: 'Auto',
        magic_prompt_option: 'On',
      },
    };
  }

  if (modelId === 'gpt-image-1.5') {
    return {
      input: {
        prompt: form.prompt,
        aspect_ratio: form.controls.aspect_ratio || '1:1',
        quality: form.controls.quality || 'high',
        background: 'auto',
        output_format: 'png',
        moderation: 'auto',
        input_fidelity: 'low',
        number_of_images: 1,
        output_compression: 90,
      },
    };
  }

  // Fallback
  return { model: vendorModel, input: { prompt: form.prompt, ...form.controls } };
}

// ── Video Create ──

export async function buildVideoCreatePayload(modelId: string, form: VideoCreateState): Promise<Record<string, unknown>> {
  const vendorModel = getVendorModelId(modelId);
  const validImages = form.images.filter(img => img.url);
  const imageUrls = await Promise.all(
    validImages.map(img => uploadMedia(img.url, img.name || 'frame.png', 'image')),
  );

  if (modelId === 'gemini-omni') {
    const resMap: Record<string, string> = { cinema: '4k', hd: '1080p', standard: '720p' };
    return {
      model: 'gemini-omni-video',
      input: {
        prompt: form.prompt,
        image_urls: imageUrls.length ? imageUrls : undefined,
        duration: String(form.duration),
        aspect_ratio: form.aspectRatio,
        resolution: resMap[form.quality] || '720p',
      },
    };
  }

  if (modelId === 'seedance2') {
    // Draft mode uses a separate, faster model
    const vendorModel = form.draftMode ? 'bytedance/seedance-2-fast' : getVendorModelId(modelId);
    // Seedance Fast only supports 480p/720p — cap resolution when draft is ON
    const resolution = form.draftMode
      ? (form.quality === 'cinema' ? '720p' : mapQualityToResolution(form.quality))
      : mapQualityToResolution(form.quality);

    const input: Record<string, unknown> = {
      prompt: form.prompt,
      generate_audio: form.generateAudio ?? true,
      resolution,
      aspect_ratio: form.aspectRatio,
      duration: form.duration,
      web_search: false,
      nsfw_checker: false,
    };

    if (form.imageMode === 'refs' && imageUrls.length >= 3) {
      // Multi-reference mode: inject @Image tags before prompt
      const tags = imageUrls.map((_, i) => `@Image${i + 1}`).join(' ');
      input.prompt = `${tags} ${form.prompt}`;
      input.reference_image_urls = imageUrls;
    } else if (form.imageMode === 'frames') {
      if (imageUrls[0]) input.first_frame_url = imageUrls[0];
      if (imageUrls[1]) input.last_frame_url = imageUrls[1];
    } else if (imageUrls.length === 1) {
      input.first_frame_url = imageUrls[0];
    } else if (imageUrls.length === 2) {
      input.first_frame_url = imageUrls[0];
      input.last_frame_url = imageUrls[1];
    }

    return { model: vendorModel, input };
  }

  if (modelId === 'kling3') {
    return {
      model: vendorModel,
      input: {
        prompt: form.prompt,
        image_urls: imageUrls.slice(0, 2), // max 2
        sound: form.generateAudio ?? true,
        duration: String(form.duration), // MUST be string
        aspect_ratio: form.aspectRatio,
        mode: form.quality === 'cinema' ? 'pro' : 'std',
        multi_shots: false,
        multi_prompt: [],
      },
    };
  }

  if (modelId === 'veo3') {
    // Veo uses a flat body (no nested input) and a different endpoint
    const veoModel = form.quality === 'cinema' ? 'veo3' : 'veo3_fast';
    return {
      prompt: form.prompt,
      model: veoModel,
      imageUrls: imageUrls.slice(0, 2),
      generationType: imageUrls.length === 2 ? 'FIRST_AND_LAST_FRAMES_2_VIDEO' : 'TEXT_2_VIDEO',
      aspect_ratio: form.aspectRatio === '1:1' ? '16:9' : form.aspectRatio, // veo doesn't support 1:1
      resolution: form.quality === 'cinema' ? '4k' : form.quality === 'hd' ? '1080p' : '720p',
      enableTranslation: true,
    };
  }

  return { model: vendorModel, input: { prompt: form.prompt } };
}

// ── Lip Sync ──

export async function buildLipSyncPayload(modelId: string, form: LipSyncState): Promise<Record<string, unknown>> {
  const audioUrl = form.audioConfig?.audioUrl;
  const actorUrl = form.actor;

  // Upload blob URLs to storage for public access
  const [imagePublicUrl, audioPublicUrl] = await Promise.all([
    actorUrl ? uploadMedia(actorUrl, 'avatar.png', 'image') : Promise.resolve(null),
    audioUrl ? uploadMedia(audioUrl, 'audio.mp3', 'audio', { duration: form.audioConfig?.duration }) : Promise.resolve(null),
  ]);

  // HeyGen: image-to-video with custom audio
  if (modelId === 'heygen') {
    return {
      type: 'image',
      image: {
        type: 'url',
        url: imagePublicUrl ?? '',
      },
      audio_url: audioPublicUrl ?? '',
      aspect_ratio: form.aspectRatio || '16:9',
      resolution: form.resolution || '1080p',
    };
  }

  // OmniHuman uses a different payload shape
  if (modelId === 'omnihuman1.5') {
    return {
      model: getVendorModelId(modelId),
      input: {
        image: imagePublicUrl ?? '',
        audio: audioPublicUrl ?? '',
        prompt: form.prompt || undefined,
        fast_mode: form.draftMode,
      },
    };
  }

  // Seedance 2.0
  const vendorModel = form.draftMode ? 'bytedance/seedance-2-fast' : getVendorModelId(modelId);
  const resolution = form.draftMode && form.resolution === '1080p' ? '720p' : form.resolution;

  const LIP_SYNC_INSTRUCTION =
    'IMPORTANT: This is a lip sync video. The avatar must lip sync precisely to the provided audio track throughout the entire clip. Do not generate independent speech or ambient scene audio. Mouth movements must match every syllable and word of the audio exactly. Prioritize facial accuracy over scene motion.';

  return {
    model: vendorModel,
    input: {
      prompt: form.prompt
        ? `${form.prompt}\n\n${LIP_SYNC_INSTRUCTION}`
        : LIP_SYNC_INSTRUCTION,
      reference_image_urls: imagePublicUrl ? [imagePublicUrl] : [],
      reference_audio_urls: audioPublicUrl ? [audioPublicUrl] : [],
      aspect_ratio: form.aspectRatio || '16:9',
      resolution,
      duration: form.duration,
      generate_audio: true,
      web_search: false,
      nsfw_checker: false,
    },
  };
}

// ── Image Remix (same models as image create, but with source images) ──

export async function buildRemixPayload(modelId: string, form: RemixState): Promise<Record<string, unknown>> {
  const resolvedModel = resolveImageModel(modelId);
  const vendorModel = getVendorModelId(resolvedModel);
  const sourceUrls = await Promise.all(
    form.sources.map((src, i) => uploadMedia(src, `source_${i}.png`, 'image')),
  );

  if (resolvedModel === 'gpt-image-2') {
    return {
      model: 'gpt-image-2-image-to-image',
      input: {
        prompt: form.prompt,
        input_urls: sourceUrls,
        aspect_ratio: form.controls.aspect_ratio || 'auto',
        resolution: form.controls.resolution || '1K',
        nsfw_checker: false,
      },
    };
  }

  return {
    model: vendorModel,
    input: {
      prompt: form.prompt,
      image_input: sourceUrls,
      aspect_ratio: form.controls.aspect_ratio,
      resolution: form.controls.resolution,
      output_format: 'png',
    },
  };
}

// ── Helpers ──

function mapQualityToResolution(quality: string): string {
  switch (quality) {
    case 'cinema': return '1080p';
    case 'hd': return '720p';
    default: return '480p';
  }
}
