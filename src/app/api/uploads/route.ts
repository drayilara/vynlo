import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createServiceClient } from '@/lib/supabase/service';

export async function GET(req: NextRequest) {
  const supabase = await createClient();
  const service = createServiceClient();

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const workspaceId = req.nextUrl.searchParams.get('workspace_id');
  if (!workspaceId) {
    return NextResponse.json({ error: 'Missing workspace_id' }, { status: 400 });
  }

  // Verify workspace belongs to user
  const { data: ws } = await service
    .from('workspaces')
    .select('id')
    .eq('id', workspaceId)
    .eq('created_by', user.id)
    .single();

  if (!ws) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { data, error } = await service
    .from('uploads')
    .select('id, filename, public_url, type, size_bytes, mime_type, created_at')
    .eq('workspace_id', workspaceId)
    .eq('visible', true)
    .in('type', ['image', 'video'])
    .order('created_at', { ascending: false });

  if (error) {
    console.error('[GET /api/uploads]', error);
    return NextResponse.json({ error: 'Failed to fetch uploads' }, { status: 500 });
  }

  return NextResponse.json({ uploads: data ?? [] });
}
