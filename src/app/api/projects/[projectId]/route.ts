import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createServiceClient } from '@/lib/supabase/service';
import { signStorageUrl } from '@/lib/supabase/sign-url';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ projectId: string }> },
) {
  const { projectId } = await params;
  const supabase = await createClient();
  const service = createServiceClient();

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // Fetch all items for this project
  const { data: items, error } = await service
    .from('projects')
    .select('*')
    .eq('project_id', projectId)
    .order('created_at', { ascending: false });

  if (error || !items?.length) {
    return NextResponse.json({ error: 'Project not found' }, { status: 404 });
  }

  // Verify workspace ownership
  const { data: workspace } = await service
    .from('workspaces')
    .select('id')
    .eq('id', items[0].workspace_id)
    .eq('created_by', user.id)
    .single();

  if (!workspace) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  // Sign all result_url and cover_url in parallel
  const signed = await Promise.all(
    items.map(async (item) => {
      const [signedResult, signedCover] = await Promise.all([
        signStorageUrl(item.result_url, service),
        item.cover_url ? signStorageUrl(item.cover_url, service) : Promise.resolve(null),
      ]);
      return {
        id: item.id,
        result_url: signedResult,
        cover_url: signedCover,
        result_type: item.result_type,
        prompt: item.prompt,
        model_id: item.model_id,
        job_created_at: item.job_created_at,
        created_at: item.created_at,
      };
    }),
  );

  return NextResponse.json({
    project_id: projectId,
    project_name: items[0].project_name,
    items: signed.filter(i => i.result_url),
  });
}

export async function PATCH(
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

  let body: { name: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  if (!body.name) {
    return NextResponse.json({ error: 'Missing name' }, { status: 400 });
  }

  // Fetch one row to verify ownership
  const { data: sample } = await service
    .from('projects')
    .select('workspace_id')
    .eq('project_id', projectId)
    .limit(1)
    .single();

  if (!sample) {
    return NextResponse.json({ error: 'Project not found' }, { status: 404 });
  }

  const { data: workspace } = await service
    .from('workspaces')
    .select('id')
    .eq('id', sample.workspace_id)
    .eq('created_by', user.id)
    .single();

  if (!workspace) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { error } = await service
    .from('projects')
    .update({ project_name: body.name })
    .eq('project_id', projectId);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ renamed: true });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ projectId: string }> },
) {
  const { projectId } = await params;
  const supabase = await createClient();
  const service = createServiceClient();

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // Verify ownership via workspace
  const { data: sample } = await service
    .from('projects')
    .select('workspace_id')
    .eq('project_id', projectId)
    .limit(1)
    .single();

  if (!sample) {
    return NextResponse.json({ error: 'Project not found' }, { status: 404 });
  }

  const { data: workspace } = await service
    .from('workspaces')
    .select('id')
    .eq('id', sample.workspace_id)
    .eq('created_by', user.id)
    .single();

  if (!workspace) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { error } = await service
    .from('projects')
    .delete()
    .eq('project_id', projectId);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ deleted: true });
}
