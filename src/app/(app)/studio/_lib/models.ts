import type { ModelDef } from './types';

export const IMAGE_MODELS: ModelDef[] = [
  /* ── Nano Banana 2 · Kie AI ── */
  {
    id: 'nano-banana-2',
    display_name: 'Nano Banana 2',
    sub: 'Google · Versatile',
    status: 'active',
    capability_ids: ['image.create', 'image.edit'],
    config: {
      'image.create': {
        controls: {
          aspect_ratio: {
            label: 'Aspect ratio',
            type: 'select',
            default: 'auto',
            options: [
              { value: 'auto', label: 'Auto' },
              { value: '1:1', label: '1:1' },
              { value: '1:4', label: '1:4' },
              { value: '1:8', label: '1:8' },
              { value: '2:3', label: '2:3' },
              { value: '3:2', label: '3:2' },
              { value: '3:4', label: '3:4' },
              { value: '4:1', label: '4:1' },
              { value: '4:3', label: '4:3' },
              { value: '4:5', label: '4:5' },
              { value: '5:4', label: '5:4' },
              { value: '8:1', label: '8:1' },
              { value: '9:16', label: '9:16' },
              { value: '16:9', label: '16:9' },
              { value: '21:9', label: '21:9' },
            ],
          },
          resolution: {
            label: 'Resolution',
            type: 'select',
            default: '1K',
            options: [
              { value: '1K', label: 'Good', sub: '1K · Fast' },
              { value: '2K', label: 'Better', sub: '2K · Balanced' },
              { value: '4K', label: 'Best', sub: '4K · Max detail' },
            ],
          },
        },
        prompt_limits: { max_chars: 20000 },
      },
      'image.edit': {
        inputs: [
          { type: 'image_upload', label: 'Reference images', min: 1, max: 14, max_size_mb: 30, accept: ['image/jpeg', 'image/png', 'image/webp'] },
        ],
        controls: {
          aspect_ratio: {
            label: 'Aspect ratio',
            type: 'select',
            default: 'auto',
            options: [
              { value: 'auto', label: 'Auto' },
              { value: '1:1', label: '1:1' },
              { value: '1:4', label: '1:4' },
              { value: '1:8', label: '1:8' },
              { value: '2:3', label: '2:3' },
              { value: '3:2', label: '3:2' },
              { value: '3:4', label: '3:4' },
              { value: '4:1', label: '4:1' },
              { value: '4:3', label: '4:3' },
              { value: '4:5', label: '4:5' },
              { value: '5:4', label: '5:4' },
              { value: '8:1', label: '8:1' },
              { value: '9:16', label: '9:16' },
              { value: '16:9', label: '16:9' },
              { value: '21:9', label: '21:9' },
            ],
          },
          resolution: {
            label: 'Resolution',
            type: 'select',
            default: '1K',
            options: [
              { value: '1K', label: 'Good', sub: '1K · Fast' },
              { value: '2K', label: 'Better', sub: '2K · Balanced' },
              { value: '4K', label: 'Best', sub: '4K · Max detail' },
            ],
          },
        },
        prompt_limits: { max_chars: 20000 },
      },
    },
    defaults: {
      'image.create': { aspect_ratio: '9:16', resolution: '4K' },
      'image.edit': { aspect_ratio: 'auto', resolution: '4K' },
    },
  },

  /* ── GPT Image 2 · Kie AI ── */
  {
    id: 'gpt-image-2',
    display_name: 'GPT Image 2',
    sub: 'OpenAI · Versatile',
    status: 'active',
    capability_ids: ['image.create', 'image.edit'],
    config: {
      'image.create': {
        controls: {
          aspect_ratio: {
            label: 'Aspect ratio',
            type: 'select',
            default: '9:16',
            options: [
              { value: 'auto', label: 'Auto' },
              { value: '1:1', label: '1:1' },
              { value: '9:16', label: '9:16' },
              { value: '16:9', label: '16:9' },
              { value: '4:3', label: '4:3' },
              { value: '3:4', label: '3:4' },
              { value: '3:2', label: '3:2' },
              { value: '2:3', label: '2:3' },
              { value: '5:4', label: '5:4' },
              { value: '4:5', label: '4:5' },
              { value: '21:9', label: '21:9' },
            ],
          },
          resolution: {
            label: 'Resolution',
            type: 'select',
            default: '1K',
            options: [
              { value: '1K', label: 'Good', sub: '1K · Fast' },
              { value: '2K', label: 'Better', sub: '2K · Balanced' },
              { value: '4K', label: 'Best', sub: '4K · Max detail' },
            ],
          },
        },
        prompt_limits: { max_chars: 20000 },
      },
      'image.edit': {
        inputs: [
          { type: 'image_upload', label: 'Reference images', min: 1, max: 10, max_size_mb: 30, accept: ['image/jpeg', 'image/png', 'image/webp'] },
        ],
        controls: {
          aspect_ratio: {
            label: 'Aspect ratio',
            type: 'select',
            default: 'auto',
            options: [
              { value: 'auto', label: 'Auto' },
              { value: '1:1', label: '1:1' },
              { value: '9:16', label: '9:16' },
              { value: '16:9', label: '16:9' },
              { value: '4:3', label: '4:3' },
              { value: '3:4', label: '3:4' },
              { value: '3:2', label: '3:2' },
              { value: '2:3', label: '2:3' },
              { value: '5:4', label: '5:4' },
              { value: '4:5', label: '4:5' },
              { value: '21:9', label: '21:9' },
            ],
          },
          resolution: {
            label: 'Resolution',
            type: 'select',
            default: '1K',
            options: [
              { value: '1K', label: 'Good', sub: '1K · Fast' },
              { value: '2K', label: 'Better', sub: '2K · Balanced' },
              { value: '4K', label: 'Best', sub: '4K · Max detail' },
            ],
          },
        },
        prompt_limits: { max_chars: 20000 },
      },
    },
    defaults: {
      'image.create': { aspect_ratio: '9:16', resolution: '1K' },
      'image.edit': { aspect_ratio: 'auto', resolution: '1K' },
    },
  },

  /* ── Nano Banana Pro · Kie AI ── */
  {
    id: 'nano-banana-pro',
    display_name: 'Nano Banana Pro',
    sub: 'Google · Pro quality',
    status: 'active',
    capability_ids: ['image.create', 'image.edit'],
    config: {
      'image.create': {
        controls: {
          aspect_ratio: {
            label: 'Aspect ratio',
            type: 'select',
            default: '1:1',
            options: [
              { value: 'auto', label: 'Auto' },
              { value: '1:1', label: '1:1' },
              { value: '2:3', label: '2:3' },
              { value: '3:2', label: '3:2' },
              { value: '3:4', label: '3:4' },
              { value: '4:3', label: '4:3' },
              { value: '4:5', label: '4:5' },
              { value: '5:4', label: '5:4' },
              { value: '9:16', label: '9:16' },
              { value: '16:9', label: '16:9' },
              { value: '21:9', label: '21:9' },
            ],
          },
          resolution: {
            label: 'Resolution',
            type: 'select',
            default: '1K',
            options: [
              { value: '1K', label: 'Good', sub: '1K · Fast' },
              { value: '2K', label: 'Better', sub: '2K · Balanced' },
              { value: '4K', label: 'Best', sub: '4K · Max detail' },
            ],
          },
        },
        prompt_limits: { max_chars: 10000 },
      },
      'image.edit': {
        inputs: [
          { type: 'image_upload', label: 'Reference images', min: 1, max: 8, max_size_mb: 30, accept: ['image/jpeg', 'image/png', 'image/webp'] },
        ],
        controls: {
          aspect_ratio: {
            label: 'Aspect ratio',
            type: 'select',
            default: '1:1',
            options: [
              { value: 'auto', label: 'Auto' },
              { value: '1:1', label: '1:1' },
              { value: '2:3', label: '2:3' },
              { value: '3:2', label: '3:2' },
              { value: '3:4', label: '3:4' },
              { value: '4:3', label: '4:3' },
              { value: '4:5', label: '4:5' },
              { value: '5:4', label: '5:4' },
              { value: '9:16', label: '9:16' },
              { value: '16:9', label: '16:9' },
              { value: '21:9', label: '21:9' },
            ],
          },
          resolution: {
            label: 'Resolution',
            type: 'select',
            default: '1K',
            options: [
              { value: '1K', label: 'Good', sub: '1K · Fast' },
              { value: '2K', label: 'Better', sub: '2K · Balanced' },
              { value: '4K', label: 'Best', sub: '4K · Max detail' },
            ],
          },
        },
        prompt_limits: { max_chars: 10000 },
      },
    },
    defaults: {
      'image.create': { aspect_ratio: '9:16', resolution: '4K' },
      'image.edit': { aspect_ratio: 'auto', resolution: '4K' },
    },
  },

  /* ── Ideogram V3 Quality · Replicate ── */
  {
    id: 'ideogram-v3-quality',
    display_name: 'Ideogram V3',
    sub: 'Ideogram · Quality',
    status: 'active',
    capability_ids: ['image.create'],
    config: {
      'image.create': {
        controls: {
          aspect_ratio: {
            label: 'Aspect ratio',
            type: 'select',
            default: '9:16',
            options: [
              { value: '1:1', label: '1:1' },
              { value: '4:3', label: '4:3' },
              { value: '3:4', label: '3:4' },
              { value: '16:9', label: '16:9' },
              { value: '9:16', label: '9:16' },
              { value: '2:3', label: '2:3' },
              { value: '3:2', label: '3:2' },
              { value: '4:5', label: '4:5' },
              { value: '5:4', label: '5:4' },
              { value: '10:16', label: '10:16' },
              { value: '16:10', label: '16:10' },
              { value: '1:2', label: '1:2' },
              { value: '2:1', label: '2:1' },
              { value: '1:3', label: '1:3' },
              { value: '3:1', label: '3:1' },
            ],
          },
        },
      },
    },
    defaults: {
      'image.create': { aspect_ratio: '9:16' },
    },
  },

  /* ── GPT Image 1.5 · Replicate ── */
  {
    id: 'gpt-image-1.5',
    display_name: 'GPT Image 1.5',
    sub: 'OpenAI · Precise',
    status: 'active',
    capability_ids: ['image.create', 'image.edit'],
    config: {
      'image.create': {
        controls: {
          aspect_ratio: {
            label: 'Aspect ratio',
            type: 'select',
            default: '1:1',
            options: [
              { value: '1:1', label: '1:1' },
              { value: '3:2', label: '3:2' },
              { value: '2:3', label: '2:3' },
            ],
          },
          quality: {
            label: 'Quality',
            type: 'select',
            default: 'high',
            options: [
              { value: 'low', label: 'Low' },
              { value: 'medium', label: 'Medium' },
              { value: 'high', label: 'High' },
            ],
          },
        },
      },
      'image.edit': {
        inputs: [
          { type: 'image_upload', label: 'Reference images', min: 1, max: 10, max_size_mb: 25, accept: ['image/jpeg', 'image/png', 'image/webp'] },
        ],
        controls: {
          quality: {
            label: 'Quality',
            type: 'select',
            default: 'high',
            options: [
              { value: 'low', label: 'Low' },
              { value: 'medium', label: 'Medium' },
              { value: 'high', label: 'High' },
            ],
          },
        },
      },
    },
    defaults: {
      'image.create': { aspect_ratio: '1:1', quality: 'high' },
      'image.edit': { quality: 'high' },
    },
  },
];
