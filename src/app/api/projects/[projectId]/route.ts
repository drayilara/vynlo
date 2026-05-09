import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createServiceClient } from '@/lib/supabase/service';
import { resolveResultUrl } from '@/lib/supabase/sign-url';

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

  // Look up credit_cost from jobs table
  const jobIds = items.map(i => i.job_id).filter(Boolean);
  const creditMap = new Map<string, number>();
  if (jobIds.length > 0) {
    const { data: jobs } = await service
      .from('jobs')
      .select('id, credit_cost')
      .in('id', jobIds);
    if (jobs) {
      for (const j of jobs) {
        if (j.credit_cost != null) creditMap.set(j.id, j.credit_cost);
      }
    }
  }

  // Resolve all result_url and cover_url to public format
  const signed = items.map(item => ({
    id: item.id,
    result_url: resolveResultUrl(item.result_url),
    cover_url: item.cover_url ? resolveResultUrl(item.cover_url) : null,
    result_type: item.result_type,
    prompt: item.prompt,
    model_id: item.model_id,
    credit_cost: creditMap.get(item.job_id) ?? null,
    job_created_at: item.job_created_at,
    created_at: item.created_at,
  }));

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
