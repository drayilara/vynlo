import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createServiceClient } from '@/lib/supabase/service';

// ── Delete individual items from a project ──

export async function DELETE(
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

  let body: { item_ids: string[] };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  if (!body.item_ids?.length) {
    return NextResponse.json({ error: 'Missing item_ids' }, { status: 400 });
  }

  // Verify ownership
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

  const { error, count } = await service
    .from('projects')
    .delete()
    .eq('project_id', projectId)
    .in('id', body.item_ids);

  if (error) {
    console.error('[DELETE /api/projects/items]', error);
    return NextResponse.json({ error: 'Failed to delete items' }, { status: 500 });
  }

  return NextResponse.json({ deleted: count ?? 0 });
}

// ── Add items to an existing project ──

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

  let body: { job_ids: string[] };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  if (!body.job_ids?.length) {
    return NextResponse.json({ error: 'Missing job_ids' }, { status: 400 });
  }

  // Get project info from existing row
  const { data: existing } = await service
    .from('projects')
    .select('project_name, workspace_id')
    .eq('project_id', projectId)
    .limit(1)
    .single();

  if (!existing) {
    return NextResponse.json({ error: 'Project not found' }, { status: 404 });
  }

  // Verify workspace ownership
  const { data: workspace } = await service
    .from('workspaces')
    .select('id')
    .eq('id', existing.workspace_id)
    .eq('created_by', user.id)
    .single();

  if (!workspace) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  // Fetch job data
  const { data: jobs, error: jobsError } = await service
    .from('jobs')
    .select('id, result_urls, cover_urls, result_type, prompt, model_id, created_at')
    .in('id', body.job_ids)
    .eq('status', 'succeeded');

  if (jobsError || !jobs?.length) {
    return NextResponse.json({ error: 'No valid jobs found' }, { status: 404 });
  }

  const rows = jobs.map(j => ({
    project_id: projectId,
    workspace_id: existing.workspace_id,
    project_name: existing.project_name,
    job_id: j.id,
    result_url: j.result_urls?.[0] ?? '',
    cover_url: j.cover_urls?.[0] ?? null,
    result_type: j.result_type ?? 'image',
    prompt: j.prompt,
    model_id: j.model_id,
    job_created_at: j.created_at,
  })).filter(r => r.result_url);

  // ON CONFLICT skip duplicates — Supabase doesn't support onConflict with partial index,
  // so we filter out jobs already in the project
  const { data: existingItems } = await service
    .from('projects')
    .select('job_id')
    .eq('project_id', projectId);

  const existingJobIds = new Set((existingItems ?? []).map(i => i.job_id));
  const newRows = rows.filter(r => !existingJobIds.has(r.job_id));

  if (newRows.length === 0) {
    return NextResponse.json({ added: 0, message: 'All items already in project' });
  }

  const { error: insertError } = await service.from('projects').insert(newRows);
  if (insertError) {
    console.error('[POST /api/projects/items]', insertError);
    return NextResponse.json({ error: 'Failed to add items' }, { status: 500 });
  }

  return NextResponse.json({ added: newRows.length });
}
