import { createClient } from '@/lib/supabase/client';
import { getWorkspaceId } from './workspace';

const UPLOAD_TIMEOUT = 60_000; // 60s
// Supabase 'uploads' bucket inherits the project's global 50MB per-file limit.
const MAX_UPLOAD_BYTES = 50 * 1024 * 1024;

function sanitizeName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_') || 'file';
}

function storageErrorMessage(err: { message?: string; statusCode?: string | number }): string {
  const msg = (err?.message || '').toLowerCase();
  const status = String(err?.statusCode ?? '');
  if (status === '413' || msg.includes('maximum allowed size') || msg.includes('exceeded the maximum')) {
    return 'File too large for storage (max 50MB).';
  }
  if (msg.includes('quota') || msg.includes('storage limit') || msg.includes('exceeded the storage')) {
    return 'Upload failed — storage is full. Free up space or upgrade your plan.';
  }
  return err?.message ? `Upload failed: ${err.message}` : 'Upload failed';
}

/** Record an already-uploaded object in the `uploads` table (server inserts the row with service role). */
async function recordUpload(meta: {
  storage_path: string;
  type: 'image' | 'audio' | 'video';
  filename: string;
  size_bytes: number;
  mime_type: string;
  duration?: number;
}): Promise<string> {
  const res = await fetch('/api/upload', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(meta),
    signal: AbortSignal.timeout(UPLOAD_TIMEOUT),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `Failed to record upload (HTTP ${res.status})`);
  }

  return (await res.json()).url;
}

/**
 * Uploads a local file/blob straight to Supabase storage from the browser, then records it.
 * Bypasses the Vercel function request-body limit (~4.5MB), so large (4K) files go through.
 */
export async function uploadFile(
  file: File | Blob,
  filename: string,
  type: 'image' | 'audio' | 'video',
  options?: { duration?: number },
): Promise<string> {
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error(`File too large (${(file.size / 1024 / 1024).toFixed(1)}MB). Maximum is 50MB.`);
  }

  const supabase = createClient();
  const wsId = await getWorkspaceId();
  const storagePath = `${wsId}/${type}/${Date.now()}_${sanitizeName(filename)}`;
  const mimeType = file.type || 'application/octet-stream';

  const { error: uploadError } = await supabase.storage
    .from('uploads')
    .upload(storagePath, file, { contentType: mimeType, upsert: false });

  if (uploadError) {
    throw new Error(storageErrorMessage(uploadError as { message?: string; statusCode?: string | number }));
  }

  return recordUpload({
    storage_path: storagePath,
    type,
    filename: sanitizeName(filename),
    size_bytes: file.size,
    mime_type: mimeType,
    duration: options?.duration,
  });
}

/**
 * Uploads a custom actor image straight to the public `actors` bucket from the browser,
 * bypassing the Vercel ~4.5MB request-body limit. Returns the storage path; the caller
 * records it via /api/user-actors (server generates the cover + inserts the row).
 */
export async function uploadActorImage(file: File, workspaceId: string): Promise<string> {
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error(`File too large (${(file.size / 1024 / 1024).toFixed(1)}MB). Maximum is 50MB.`);
  }

  const supabase = createClient();
  const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
  const storagePath = `${workspaceId}/${crypto.randomUUID()}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from('actors')
    .upload(storagePath, file, { contentType: file.type || 'application/octet-stream', upsert: false });

  if (uploadError) {
    throw new Error(storageErrorMessage(uploadError as { message?: string; statusCode?: string | number }));
  }

  return storagePath;
}

export interface PageImageCandidate {
  url: string;
  alt?: string;
  width?: number;
  height?: number;
}

export type ResolveResult =
  | { kind: 'image'; url: string; filename: string; sizeBytes: number; mimeType: string }
  | { kind: 'page'; title?: string; images: PageImageCandidate[] };

/**
 * Resolves a pasted link server-side: direct image URLs are fetched, validated and
 * stored (returns the public Supabase URL); HTML pages return candidate product images.
 */
export async function resolveUrl(
  url: string,
  opts?: { maxBytes?: number; allowedMime?: string[] },
): Promise<ResolveResult> {
  const wsId = await getWorkspaceId().catch(() => null);
  const res = await fetch('/api/resolve-url', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      url,
      type: 'image',
      max_bytes: opts?.maxBytes,
      allowed_mime: opts?.allowedMime,
      workspace_id: wsId,
    }),
    signal: AbortSignal.timeout(UPLOAD_TIMEOUT),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Failed to fetch that link (HTTP ${res.status})`);
  }

  if (data.kind === 'page') {
    return { kind: 'page', title: data.title, images: data.images || [] };
  }
  return {
    kind: 'image',
    url: data.url,
    filename: data.filename,
    sizeBytes: data.size_bytes ?? 0,
    mimeType: data.mime_type || 'image/jpeg',
  };
}

/**
 * Imports an image from a pasted link, auto-taking the first candidate when the
 * link is a product page. Used by studio slots; activation shows a picker instead.
 */
export async function importImageFromUrl(
  url: string,
  opts?: { maxBytes?: number; allowedMime?: string[] },
): Promise<{ url: string; filename: string; sizeBytes: number }> {
  const result = await resolveUrl(url, opts);
  if (result.kind === 'image') return result;
  const first = result.images[0];
  if (!first) throw new Error('No image found at that link');
  const second = await resolveUrl(first.url, opts);
  if (second.kind !== 'image') throw new Error('No image found at that link');
  return second;
}

/**
 * Resolves a media URL to a public Supabase URL.
 * - Public URLs (piped assets): re-uploaded server-side via source_url (visible=false), tiny request body.
 * - Blob URLs (user files): fetched then uploaded directly to Supabase (visible=true).
 */
export async function uploadMedia(
  url: string,
  filename: string,
  type: 'image' | 'audio' | 'video',
  options?: { duration?: number },
): Promise<string> {
  // Public URL (piped asset) — server-side re-upload (bytes never transit the browser→Vercel path)
  if (url.startsWith('https://') || url.startsWith('http://')) {
    const wsId = await getWorkspaceId().catch(() => null);
    const res = await fetch('/api/upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ source_url: url, type, workspace_id: wsId }),
      signal: AbortSignal.timeout(UPLOAD_TIMEOUT),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `Upload failed (HTTP ${res.status})`);
    }
    return (await res.json()).url;
  }

  // Blob URL — fetch the bytes then upload directly to Supabase
  const res = await fetch(url);
  if (!res.ok) throw new Error('Failed to fetch local blob (URL may have been revoked)');
  const blob = await res.blob();
  if (blob.type.startsWith('text/')) {
    throw new Error('Invalid image: blob URL returned text content (likely revoked or expired)');
  }
  return uploadFile(blob, filename, type, options);
}
