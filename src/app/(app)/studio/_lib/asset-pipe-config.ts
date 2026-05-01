// ============================================================
// Asset pipe-in config
// Maps a drop-slot id to the asset kinds it accepts.
// When a drag event enters a drop zone, we check the zone's
// slot id against this config and the dragged asset's `kind`.
// ============================================================

import type { Asset, ToolRoute } from './types';

export const ASSET_KINDS = {
  IMAGE: 'image',
  VIDEO: 'video',
  AUDIO: 'audio',
} as const;

// Each slot defines the `accepts` set — kinds it can receive.
// Unknown slots default to [IMAGE] (safe default for source images).
export const SLOT_ACCEPTS: Record<string, string[]> = {
  // Video: image-to-video
  'video-create.source':  ['image'],
  'video-create.frame1':  ['image'],
  'video-create.frame2':  ['image'],
  'video-create.ref':     ['image'],
  // UGC
  'ugc.actor':            ['image'],
  'ugc.audio':            ['audio'],
  // Face swap
  'face-swap.source':     ['image', 'video'],
  // Product placement
  'product.source':       ['image'],
  // Remix
  'remix.source':         ['image'],
  // Image tools
  'image-edit.source':    ['image'],
  // Generic fallback for anything else
  'generic.source':       ['image', 'video'],
};

export function slotAccepts(slotId: string, kind: string): boolean {
  const accepts = SLOT_ACCEPTS[slotId] || ['image'];
  return accepts.includes(kind);
}

// Uniform dataTransfer payload format for draggable assets.
// Serialize as JSON under a custom MIME type + a plaintext fallback.
export const DRAG_MIME = 'application/x-vynlo-asset';

export function setAssetDragPayload(dt: DataTransfer, asset: Partial<Asset>): Asset {
  const payload = {
    id: asset.id || ('drag-' + Date.now()),
    src: asset.src || '',
    kind: asset.kind || 'image',
    model: asset.model,
    ratio: asset.ratio,
    duration: asset.duration,
    prompt: asset.prompt,
    name: asset.name,
    origin: asset.origin || 'history',
  } as Asset;
  try {
    dt.setData(DRAG_MIME, JSON.stringify(payload));
    dt.setData('text/plain', asset.src || asset.name || '');
  } catch { /* noop */ }
  dt.effectAllowed = 'copy';
  return payload;
}

export function getAssetDragPayload(dt: DataTransfer): Asset | null {
  try {
    const raw = dt.getData(DRAG_MIME);
    if (!raw) return null;
    return JSON.parse(raw) as Asset;
  } catch { return null; }
}

// Peek at the dragged kind WITHOUT reading data (which is only available on drop
// in most browsers for security reasons). Uses a module-level var set by dragstart.
let _activeDragKind: string | null = null;
let _activeDragAsset: Asset | null = null;

export function setActiveDrag(asset: Asset | null) {
  _activeDragKind = asset?.kind || null;
  _activeDragAsset = asset ?? null;
}
export function clearActiveDrag() {
  _activeDragKind = null;
  _activeDragAsset = null;
}
export function getActiveDragKind(): string | null { return _activeDragKind; }
export function getActiveDragAsset(): Asset | null { return _activeDragAsset; }

// Maps a "use in tool" id to the app-state route + form destination.
// `accepts` declares which asset kinds can pipe into each tool — adding a
// new tool here automatically surfaces it in menus and piping logic.
export const USE_IN_TOOL_ROUTES: Record<string, ToolRoute> = {
  // Image tools (accept image assets)
  'remix':        { media: 'image', editTool: 'remix',   formKey: 'remix',       field: 'sources', label: 'Edit',            icon: 'auto_awesome_mosaic', accepts: ['image'] },
  // Video tools (accept image assets)
  'video-create': { media: 'video', editTool: 'create',  formKey: 'videoCreate', field: 'images',  label: 'Create video',    icon: 'videocam', accepts: ['image'] },
  'lipsync':      { media: 'video', editTool: 'lipsync', formKey: 'lipsync',     field: 'actor',   label: 'Lip sync',        icon: 'record_voice_over', accepts: ['image'] },
};

// Config-driven: filters routes by accepted asset kind.
// Adding a new tool to USE_IN_TOOL_ROUTES auto-surfaces it here.
export function getUseInOptions(assetKind: string): string[] {
  return Object.entries(USE_IN_TOOL_ROUTES)
    .filter(([, route]) => route.accepts.includes(assetKind as 'image' | 'video'))
    .map(([id]) => id);
}
