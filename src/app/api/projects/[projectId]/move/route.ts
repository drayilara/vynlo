import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createServiceClient } from '@/lib/supabase/service';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ projectId: string }> },
) {
  const { projectId } = await params;
  const supabase = await createClient();
  const service = createServiceClient();

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body: { item_ids: string[]; target_project_id: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  if (!body.item_ids?.length || !body.target_project_id) {
    return NextResponse.json({ error: 'Missing item_ids or target_project_id' }, { status: 400 });
  }

  // Verify source project ownership
  const { data: source } = await service
    .from('projects')
    .select('workspace_id')
    .eq('project_id', projectId)
    .limit(1)
    .single();

  if (!source) {
    return NextResponse.json({ error: 'Source project not found' }, { status: 404 });
  }

  const { data: workspace } = await service
    .from('workspaces')
    .select('id')
    .eq('id', source.workspace_id)
    .eq('created_by', user.id)
    .single();

  if (!workspace) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  // Get target project name
  const { data: target } = await service
    .from('projects')
    .select('project_name')
    .eq('project_id', body.target_project_id)
    .limit(1)
    .single();

  if (!target) {
    return NextResponse.json({ error: 'Target project not found' }, { status: 404 });
  }

  // Move items: update project_id and project_name
  const { error, count } = await service
    .from('projects')
    .update({ project_id: body.target_project_id, project_name: target.project_name })
    .eq('project_id', projectId)
    .in('id', body.item_ids);

  if (error) {
    console.error('[POST /api/projects/move]', error);
    return NextResponse.json({ error: 'Failed to move items' }, { status: 500 });
  }

  return NextResponse.json({ moved: count ?? 0 });
}
