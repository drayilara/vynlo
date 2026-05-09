import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createServiceClient } from '@/lib/supabase/service';

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const service = createServiceClient();

  // Fetch the upload row (must belong to this user)
  const { data: upload, error: fetchErr } = await service
    .from('uploads')
    .select('id, storage_path, user_id')
    .eq('id', id)
    .single();

  if (fetchErr || !upload) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  if (upload.user_id !== user.id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  // Delete from storage
  await service.storage.from('uploads').remove([upload.storage_path]);

  // Delete from database
  const { error: deleteErr } = await service
    .from('uploads')
    .delete()
    .eq('id', id);

  if (deleteErr) {
    console.error('[DELETE /api/uploads/:id]', deleteErr);
    return NextResponse.json({ error: 'Failed to delete' }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
