import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createServiceClient } from '@/lib/supabase/service';

const MAX_SIZE = 50 * 1024 * 1024; // 50MB
const FETCH_TIMEOUT = 30_000; // 30s

const ALLOWED_TYPES: Record<string, string[]> = {
  image: ['image/png', 'image/jpeg', 'image/webp', 'image/bmp', 'image/tiff', 'image/gif'],
  audio: ['audio/mpeg', 'audio/wav', 'audio/mp4', 'audio/x-m4a', 'audio/ogg', 'audio/webm'],
  video: ['video/mp4', 'video/webm', 'video/quicktime'],
};

const MIME_TO_EXT: Record<string, string> = {
  'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif',
  'image/bmp': 'bmp', 'image/tiff': 'tiff',
  'audio/mpeg': 'mp3', 'audio/wav': 'wav', 'audio/mp4': 'm4a', 'audio/ogg': 'ogg',
  'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov',
};

// ── Shared helpers ──

async function resolveWorkspaceId(service: ReturnType<typeof createServiceClient>, userId: string, clientId?: string | null): Promise<string> {
  if (clientId) return clientId;
  const { data: workspace } = await service
    .from('workspaces')
    .select('id')
    .eq('created_by', userId)
    .limit(1)
    .single();
  return workspace?.id ?? userId;
}

async function storeAndTrack(
  service: ReturnType<typeof createServiceClient>,
  opts: {
    buffer: Buffer;
    contentType: string;
    storagePath: string;
    userId: string;
    workspaceId: string;
    type: string;
    filename: string;
    sizeBytes: number;
    visible: boolean;
    durationSeconds?: number | null;
  },
) {
  const { error: uploadError } = await service.storage
    .from('uploads')
    .upload(opts.storagePath, opts.buffer, {
      contentType: opts.contentType,
      upsert: false,
    });

  if (uploadError) {
    console.error('[upload] storage error:', uploadError);
    return { error: 'Upload failed' };
  }

  const { data: urlData } = service.storage
    .from('uploads')
    .getPublicUrl(opts.storagePath);

  const publicUrl = urlData.publicUrl;

  const { data: row, error: dbError } = await service
    .from('uploads')
    .insert({
      user_id: opts.userId,
      workspace_id: opts.workspaceId,
      type: opts.type,
      filename: opts.filename,
      storage_path: opts.storagePath,
      public_url: publicUrl,
      mime_type: opts.contentType,
      size_bytes: opts.sizeBytes,
      duration_seconds: opts.durationSeconds ?? null,
      visible: opts.visible,
    })
    .select('id')
    .single();

  if (dbError) {
    console.error('[upload] db error:', dbError);
  }

  return {
    id: row?.id ?? null,
    url: publicUrl,
    type: opts.type,
    filename: opts.filename,
    size_bytes: opts.sizeBytes,
  };
}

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

    let res: Response;
    try {
      res = await fetch(source_url, { signal: AbortSignal.timeout(FETCH_TIMEOUT) });
    } catch {
      return NextResponse.json({ error: 'Failed to fetch source URL' }, { status: 400 });
    }

    if (!res.ok) {
      return NextResponse.json({ error: `Source URL returned ${res.status}` }, { status: 400 });
    }

    const buffer = Buffer.from(await res.arrayBuffer());
    if (buffer.byteLength > MAX_SIZE) {
      return NextResponse.json({ error: `File too large (max ${MAX_SIZE / 1024 / 1024}MB)` }, { status: 400 });
    }

    const mimeType = res.headers.get('content-type')?.split(';')[0].trim() || 'application/octet-stream';
    if (!ALLOWED_TYPES[type].includes(mimeType)) {
      return NextResponse.json({ error: `Source returned ${mimeType} instead of ${type}` }, { status: 400 });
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
