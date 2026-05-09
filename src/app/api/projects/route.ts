import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createServiceClient } from '@/lib/supabase/service';
import { resolveResultUrl } from '@/lib/supabase/sign-url';

async function verifyWorkspace(userId: string, workspaceId: string, service: ReturnType<typeof createServiceClient>) {
  const { data } = await service
    .from('workspaces')
    .select('id')
    .eq('id', workspaceId)
    .eq('created_by', userId)
    .single();
  return !!data;
}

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

  if (!(await verifyWorkspace(user.id, workspaceId, service))) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  // Aggregate projects: name, count, latest 3 thumbnail URLs
  const { data, error } = await service
    .from('projects')
    .select('project_id, project_name, cover_url, result_url, created_at')
    .eq('workspace_id', workspaceId)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('[GET /api/projects]', error);
    return NextResponse.json({ error: 'Failed to fetch projects' }, { status: 500 });
  }

  // Group by project_id in JS (Supabase JS client doesn't support GROUP BY)
  const map = new Map<string, { project_id: string; project_name: string; count: number; thumbs: string[]; last_added: string }>();
  for (const row of data ?? []) {
    const hasAsset = !!row.result_url;
    const thumb = row.cover_url || row.result_url;
    const existing = map.get(row.project_id);
    if (existing) {
      if (hasAsset) existing.count++;
      if (existing.thumbs.length < 3 && thumb) existing.thumbs.push(thumb);
      if (row.created_at > existing.last_added) existing.last_added = row.created_at;
    } else {
      map.set(row.project_id, {
        project_id: row.project_id,
        project_name: row.project_name,
        count: hasAsset ? 1 : 0,
        thumbs: thumb ? [thumb] : [],
        last_added: row.created_at,
      });
    }
  }

  const projects = Array.from(map.values())
    .sort((a, b) => new Date(b.last_added).getTime() - new Date(a.last_added).getTime());

  // Resolve thumbnail URLs to public format
  const signed = projects.map(p => ({
    ...p,
    thumbs: p.thumbs.map((u: string) => resolveResultUrl(u)).filter(Boolean) as string[],
  }));

  return NextResponse.json({ projects: signed });
}

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const service = createServiceClient();

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body: { workspace_id: string; name: string; job_ids: string[] };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const { workspace_id, name, job_ids } = body;
  if (!workspace_id || !name) {
    return NextResponse.json({ error: 'Missing workspace_id or name' }, { status: 400 });
  }

  if (!(await verifyWorkspace(user.id, workspace_id, service))) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const projectId = crypto.randomUUID();

  // Empty project — insert a placeholder row
  if (!job_ids?.length) {
    const { error: insertError } = await service.from('projects').insert({
      project_id: projectId,
      workspace_id,
      project_name: name,
      result_url: '',
      result_type: 'image',
    });
    if (insertError) {
      console.error('[POST /api/projects]', insertError);
      return NextResponse.json({ error: 'Failed to create project' }, { status: 500 });
    }
    return NextResponse.json({ project_id: projectId, name, added: 0 }, { status: 201 });
  }

  // Fetch job data for all requested jobs
  const { data: jobs, error: jobsError } = await service
    .from('jobs')
    .select('id, result_urls, cover_urls, result_type, prompt, model_id, created_at')
    .in('id', job_ids)
    .eq('status', 'succeeded');

  if (jobsError || !jobs?.length) {
    return NextResponse.json({ error: 'No valid jobs found' }, { status: 404 });
  }

  const rows = jobs.map(j => ({
    project_id: projectId,
    workspace_id: workspace_id,
    project_name: name,
    job_id: j.id,
    result_url: j.result_urls?.[0] ?? '',
    cover_url: j.cover_urls?.[0] ?? null,
    result_type: j.result_type ?? 'image',
    prompt: j.prompt,
    model_id: j.model_id,
    job_created_at: j.created_at,
  })).filter(r => r.result_url);

  const { error: insertError } = await service.from('projects').insert(rows);
  if (insertError) {
    console.error('[POST /api/projects]', insertError);
    return NextResponse.json({ error: 'Failed to create project' }, { status: 500 });
  }

  return NextResponse.json({ project_id: projectId, name, added: rows.length }, { status: 201 });
}
