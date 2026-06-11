import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createServiceClient } from '@/lib/supabase/service';
import { ALLOWED_TYPES, MIME_TO_EXT, resolveWorkspaceId, storeAndTrack } from '@/lib/uploads/ingest';
import { safeFetch, SafeFetchError } from '@/lib/uploads/safe-fetch';

const MAX_SIZE = 50 * 1024 * 1024; // 50MB
const FETCH_TIMEOUT = 30_000; // 30s

// ── Route handler ──

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const contentType = req.headers.get('content-type') || '';
  const service = createServiceClient();

  // JSON mode: either record-only (client uploaded directly) or server-side fetch (piped assets)
  if (contentType.includes('application/json')) {
    const body = await req.json() as {
      source_url?: string; storage_path?: string; type?: string; workspace_id?: string;
      filename?: string; size_bytes?: number; mime_type?: string; duration?: number;
    };
    const { source_url, type, workspace_id } = body;

    if (!type || !ALLOWED_TYPES[type]) {
      return NextResponse.json({ error: 'valid type is required' }, { status: 400 });
    }

    // Record-only mode: bytes were uploaded directly to storage by the authenticated client
    if (body.storage_path) {
      const workspaceId = await resolveWorkspaceId(service, user.id, null);
      if (!body.storage_path.startsWith(`${workspaceId}/`)) {
        return NextResponse.json({ error: 'Invalid storage path' }, { status: 400 });
      }
      const mimeType = body.mime_type && ALLOWED_TYPES[type].includes(body.mime_type)
        ? body.mime_type
        : 'application/octet-stream';
      const { data: urlData } = service.storage.from('uploads').getPublicUrl(body.storage_path);
      const publicUrl = urlData.publicUrl;
      const filename = body.filename || body.storage_path.split('/').pop() || 'file';

      const { data: row, error: dbError } = await service
        .from('uploads')
        .insert({
          user_id: user.id,
          workspace_id: workspaceId,
          type,
          filename,
          storage_path: body.storage_path,
          public_url: publicUrl,
          mime_type: mimeType,
          size_bytes: body.size_bytes ?? 0,
          duration_seconds: body.duration ?? null,
          visible: type !== 'audio',
        })
        .select('id')
        .single();

      if (dbError) {
        console.error('[upload] record db error:', dbError);
        return NextResponse.json({ error: 'Failed to record upload' }, { status: 500 });
      }
      return NextResponse.json({ id: row?.id ?? null, url: publicUrl, type, filename, size_bytes: body.size_bytes ?? 0 });
    }

    if (!source_url) {
      return NextResponse.json({ error: 'source_url or storage_path is required' }, { status: 400 });
    }

    let buffer: Buffer;
    let mimeType: string;
    try {
      const fetched = await safeFetch(source_url, {
        maxBytes: MAX_SIZE,
        timeoutMs: FETCH_TIMEOUT,
        allowedContentTypes: ALLOWED_TYPES[type],
      });
      buffer = fetched.buffer;
      mimeType = fetched.contentType;
    } catch (err) {
      if (err instanceof SafeFetchError) {
        return NextResponse.json({ error: err.message }, { status: 400 });
      }
      return NextResponse.json({ error: 'Failed to fetch source URL' }, { status: 400 });
    }
    const ext = MIME_TO_EXT[mimeType] || 'bin';
    const workspaceId = await resolveWorkspaceId(service, user.id, workspace_id);
    const filename = `piped_${Date.now()}.${ext}`;
    const storagePath = `${workspaceId}/${type}/${filename}`;

    const result = await storeAndTrack(service, {
      buffer, contentType: mimeType, storagePath,
      userId: user.id, workspaceId, type, filename,
      sizeBytes: buffer.byteLength, visible: false,
    });

    if ('error' in result) {
      return NextResponse.json({ error: result.error }, { status: 500 });
    }
    return NextResponse.json(result);
  }

  // Direct file bytes no longer transit this route — clients upload to storage and POST JSON.
  return NextResponse.json({ error: 'Send JSON (storage_path or source_url), not multipart' }, { status: 415 });
}
