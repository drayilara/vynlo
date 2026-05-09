import { createClient } from '@/lib/supabase/server';
import { createServiceClient } from '@/lib/supabase/service';
import { isAdmin } from '@/lib/auth/admin';
import { NextResponse } from 'next/server';

export async function GET() {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const service = createServiceClient();

  const { data: workspace } = await service
    .from('workspaces')
    .select('id')
    .eq('created_by', user.id)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  const workspaceId = workspace?.id;

  const [systemRes, userRes, favRes] = await Promise.all([
    service
      .from('actors')
      .select('*')
      .eq('active', true)
      .order('sort_order'),
    service
      .from('user_actors')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false }),
    workspaceId
      ? service
          .from('actor_favorites')
          .select('actor_id')
          .eq('workspace_id', workspaceId)
      : Promise.resolve({ data: [] }),
  ]);

  return NextResponse.json({
    actors: systemRes.data ?? [],
    userActors: userRes.data ?? [],
    favoriteIds: (favRes.data ?? []).map((f: { actor_id: string }) => f.actor_id),
    isAdmin: isAdmin(user.id),
  });
}
