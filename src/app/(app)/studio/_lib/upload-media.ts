const UPLOAD_TIMEOUT = 60_000; // 60s

function getWorkspaceIdFromUrl(): string | null {
  const match = window.location.pathname.match(/^\/workspace\/([^/]+)/);
  return match ? match[1] : null;
}

async function postUpload(body: FormData | string, isJson: boolean): Promise<string> {
  const res = await fetch('/api/upload', {
    method: 'POST',
    ...(isJson
      ? { headers: { 'Content-Type': 'application/json' }, body: body as string }
      : { body: body as FormData }),
    signal: AbortSignal.timeout(UPLOAD_TIMEOUT),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Upload failed');
  }

  const data = await res.json();
  return data.url;
}

/**
 * Uploads media to Supabase storage and returns a public URL.
 * - Blob URLs: uploaded directly via FormData
 * - Public URLs (piped assets): re-uploaded server-side via source_url (visible=false)
 */
export async function uploadMedia(
  url: string,
  filename: string,
  type: 'image' | 'audio' | 'video',
  options?: { duration?: number },
): Promise<string> {
  const wsId = getWorkspaceIdFromUrl();

  // Public URL (piped asset) — re-upload server-side
  if (url.startsWith('https://') || url.startsWith('http://')) {
    return postUpload(
      JSON.stringify({ source_url: url, type, workspace_id: wsId }),
      true,
    );
  }

  // Blob URL — upload directly via FormData
  const res = await fetch(url);
  if (!res.ok) throw new Error('Failed to fetch local blob (URL may have been revoked)');
  const blob = await res.blob();
  if (blob.type.startsWith('text/')) {
    throw new Error('Invalid image: blob URL returned text content (likely revoked or expired)');
  }
  const form = new FormData();
  form.append('file', blob, filename);
  form.append('type', type);
  if (options?.duration) form.append('duration', String(options.duration));
  if (wsId) form.append('workspace_id', wsId);

  return postUpload(form, false);
}
