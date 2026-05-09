import { createClient } from '@/lib/supabase/server';
import { createServiceClient } from '@/lib/supabase/service';
import { isAdmin } from '@/lib/auth/admin';
import { generateImageCover } from '@/lib/job-engine/generate-cover';
import { NextResponse } from 'next/server';

async function requireAdmin() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user || !isAdmin(user.id)) return null;
  return user;
}

export async function GET() {
  const user = await requireAdmin();
  if (!user) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const service = createServiceClient();
  const { data } = await service
    .from('actors')
    .select('*')
    .order('sort_order');

  return NextResponse.json({ actors: data ?? [] });
}

export async function POST(request: Request) {
  const user = await requireAdmin();
  if (!user) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const service = createServiceClient();
  const contentType = request.headers.get('content-type') || '';

  let imageUrl: string;
  let coverUrl: string | null = null;
  let name: string;
  let gender: string;
  let ageRange: string;
  let vertical: string;
  let sortOrder: number;

  if (contentType.includes('multipart/form-data')) {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    name = formData.get('name') as string;
    gender = formData.get('gender') as string;
    ageRange = formData.get('age_range') as string;
    vertical = formData.get('vertical') as string;
    sortOrder = parseInt(formData.get('sort_order') as string) || 0;

    if (!file || !name || !gender || !ageRange || !vertical) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const id = crypto.randomUUID();
    const ext = file.name.split('.').pop() || 'jpg';
    const originalPath = `system/${id}.${ext}`;
    const coverPath = `system/${id}_cover.webp`;

    const [uploadResult, coverBuffer] = await Promise.all([
      service.storage.from('actors').upload(originalPath, buffer, { contentType: file.type, upsert: false }),
      generateImageCover(buffer),
    ]);

    if (uploadResult.error) {
      return NextResponse.json({ error: 'Upload failed' }, { status: 500 });
    }

    imageUrl = service.storage.from('actors').getPublicUrl(originalPath).data.publicUrl;

    if (coverBuffer) {
      const { error: coverErr } = await service.storage
        .from('actors')
        .upload(coverPath, coverBuffer, { contentType: 'image/webp', upsert: false });
      if (!coverErr) {
        coverUrl = service.storage.from('actors').getPublicUrl(coverPath).data.publicUrl;
      }
    }
  } else {
    const body = await request.json();
    imageUrl = body.image_url;
    name = body.name;
    gender = body.gender;
    ageRange = body.age_range;
    vertical = body.vertical;
    sortOrder = body.sort_order || 0;

    if (!imageUrl || !name || !gender || !ageRange || !vertical) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    try {
      const res = await fetch(imageUrl);
      const buffer = Buffer.from(await res.arrayBuffer());
      const coverBuffer = await generateImageCover(buffer);
      if (coverBuffer) {
        const coverPath = `system/${crypto.randomUUID()}_cover.webp`;
        const { error: coverErr } = await service.storage
          .from('actors')
          .upload(coverPath, coverBuffer, { contentType: 'image/webp', upsert: false });
        if (!coverErr) {
          coverUrl = service.storage.from('actors').getPublicUrl(coverPath).data.publicUrl;
        }
      }
    } catch {}
  }

  const { data: actor, error: insertError } = await service
    .from('actors')
    .insert({
      name,
      image_url: imageUrl,
      cover_url: coverUrl,
      gender,
      age_range: ageRange,
      vertical,
      sort_order: sortOrder,
    })
    .select()
    .single();

  if (insertError) {
    return NextResponse.json({ error: 'Failed to save actor' }, { status: 500 });
  }

  return NextResponse.json({ actor });
}
