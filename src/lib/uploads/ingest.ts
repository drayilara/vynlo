import type { createServiceClient } from '@/lib/supabase/service';

export const ALLOWED_TYPES: Record<string, string[]> = {
  image: ['image/png', 'image/jpeg', 'image/webp', 'image/bmp', 'image/tiff', 'image/gif'],
  audio: ['audio/mpeg', 'audio/wav', 'audio/mp4', 'audio/x-m4a', 'audio/ogg', 'audio/webm'],
  video: ['video/mp4', 'video/webm', 'video/quicktime'],
};

export const MIME_TO_EXT: Record<string, string> = {
  'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif',
  'image/bmp': 'bmp', 'image/tiff': 'tiff',
  'audio/mpeg': 'mp3', 'audio/wav': 'wav', 'audio/mp4': 'm4a', 'audio/ogg': 'ogg',
  'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov',
};

type ServiceClient = ReturnType<typeof createServiceClient>;

export async function resolveWorkspaceId(service: ServiceClient, userId: string, clientId?: string | null): Promise<string> {
  if (clientId) return clientId;
  const { data: workspace } = await service
    .from('workspaces')
    .select('id')
    .eq('created_by', userId)
    .limit(1)
    .single();
  return workspace?.id ?? userId;
}

export async function storeAndTrack(
  service: ServiceClient,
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
