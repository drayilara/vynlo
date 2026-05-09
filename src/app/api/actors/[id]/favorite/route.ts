import { createClient } from '@/lib/supabase/server';
import { createServiceClient } from '@/lib/supabase/service';
import { NextResponse } from 'next/server';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { workspace_id } = await request.json();
  if (!workspace_id) {
    return NextResponse.json({ error: 'Missing workspace_id' }, { status: 400 });
  }

  const service = createServiceClient();

  const { data: existing } = await service
    .from('actor_favorites')
    .select('actor_id')
    .eq('workspace_id', workspace_id)
    .eq('actor_id', id)
    .maybeSingle();

  if (existing) {
    await service
      .from('actor_favorites')
      .delete()
      .eq('workspace_id', workspace_id)
      .eq('actor_id', id);
    return NextResponse.json({ favorited: false });
  }

  await service
    .from('actor_favorites')
    .insert({ workspace_id, actor_id: id, favorited_by: user.id });

  return NextResponse.json({ favorited: true });
}
