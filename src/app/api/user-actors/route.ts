import { createClient } from '@/lib/supabase/server';
import { createServiceClient } from '@/lib/supabase/service';
import { generateImageCover } from '@/lib/job-engine/generate-cover';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { storage_path, name } = await request.json() as {
    storage_path?: string; name?: string | null;
  };
  if (!storage_path) {
    return NextResponse.json({ error: 'storage_path is required' }, { status: 400 });
  }

  const service = createServiceClient();

  // Resolve the user's workspace (matching middleware's selection) and confirm the path belongs to it.
  const { data: workspace } = await service
    .from('workspaces')
    .select('id')
    .eq('created_by', user.id)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  const workspaceId = workspace?.id ?? user.id;

  if (!storage_path.startsWith(`${workspaceId}/`)) {
    return NextResponse.json({ error: 'Invalid storage path' }, { status: 400 });
  }

  // Bytes are already in the `actors` bucket (uploaded browser-direct). Pull them back
  // with the service role to generate a cover — independent of the bucket's public access.
  const { data: blob, error: downloadError } = await service.storage.from('actors').download(storage_path);
  if (downloadError || !blob) {
    return NextResponse.json({ error: 'Uploaded image not found' }, { status: 400 });
  }
  const buffer = Buffer.from(await blob.arrayBuffer());

  let coverUrl: string | null = null;
  const coverBuffer = await generateImageCover(buffer);
  if (coverBuffer) {
    const coverPath = `${storage_path.replace(/\.[^.]+$/, '')}_cover.webp`;
    const { error: coverErr } = await service.storage
      .from('actors')
      .upload(coverPath, coverBuffer, { contentType: 'image/webp', upsert: false });
    if (!coverErr) {
      coverUrl = service.storage.from('actors').getPublicUrl(coverPath).data.publicUrl;
    }
  }

  const imageUrl = service.storage.from('actors').getPublicUrl(storage_path).data.publicUrl;

  const { data: actor, error: insertError } = await service
    .from('user_actors')
    .insert({
      user_id: user.id,
      workspace_id: workspaceId,
      image_url: imageUrl,
      cover_url: coverUrl,
      name: name ?? null,
    })
    .select()
    .single();

  if (insertError) {
    return NextResponse.json({ error: 'Failed to save actor' }, { status: 500 });
  }

  return NextResponse.json({ actor });
}
