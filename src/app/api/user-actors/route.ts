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

  const formData = await request.formData();
  const file = formData.get('file') as File | null;
  const name = (formData.get('name') as string) || null;
  const workspaceId = formData.get('workspace_id') as string;

  if (!file || !workspaceId) {
    return NextResponse.json({ error: 'Missing file or workspace_id' }, { status: 400 });
  }

  const service = createServiceClient();
  const buffer = Buffer.from(await file.arrayBuffer());
  const id = crypto.randomUUID();
  const ext = file.name.split('.').pop() || 'jpg';
  const originalPath = `${workspaceId}/${id}.${ext}`;
  const coverPath = `${workspaceId}/${id}_cover.webp`;

  const [uploadResult, coverBuffer] = await Promise.all([
    service.storage.from('actors').upload(originalPath, buffer, { contentType: file.type, upsert: false }),
    generateImageCover(buffer),
  ]);

  if (uploadResult.error) {
    return NextResponse.json({ error: 'Upload failed' }, { status: 500 });
  }

  let coverUrl: string | null = null;
  if (coverBuffer) {
    const { error: coverErr } = await service.storage
      .from('actors')
      .upload(coverPath, coverBuffer, { contentType: 'image/webp', upsert: false });

    if (!coverErr) {
      coverUrl = service.storage.from('actors').getPublicUrl(coverPath).data.publicUrl;
    }
  }

  const imageUrl = service.storage.from('actors').getPublicUrl(originalPath).data.publicUrl;

  const { data: actor, error: insertError } = await service
    .from('user_actors')
    .insert({
      user_id: user.id,
      workspace_id: workspaceId,
      image_url: imageUrl,
      cover_url: coverUrl,
      name,
    })
    .select()
    .single();

  if (insertError) {
    return NextResponse.json({ error: 'Failed to save actor' }, { status: 500 });
  }

  return NextResponse.json({ actor });
}
