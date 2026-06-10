import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createJob } from '@/lib/job-engine/engine';
import { InsufficientCreditsError } from '@/lib/credits-engine';
import { ModelLockedError } from '@/lib/billing/entitlements';
import type { JobInput, JobRow } from '@/lib/job-engine/types';

export async function POST(req: NextRequest) {
  const supabase = await createClient();

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body: JobInput;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const { workspace_id, tool, model_id, vendor } = body;
  if (!workspace_id || !tool || !model_id || !vendor) {
    return NextResponse.json(
      { error: 'Missing required fields: workspace_id, tool, model_id, vendor' },
      { status: 400 },
    );
  }

  try {
    const result = await createJob(user.id, body);
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    if (err instanceof ModelLockedError) {
      return NextResponse.json({ error: err.message, code: 'model_locked' }, { status: 403 });
    }
    if (err instanceof InsufficientCreditsError) {
      return NextResponse.json({ error: err.message || 'Insufficient credits' }, { status: 402 });
    }
    const message = err instanceof Error ? err.message : 'Failed to create job';
    console.error('[POST /api/jobs]', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const supabase = await createClient();

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const workspaceId = req.nextUrl.searchParams.get('workspace_id');
  if (!workspaceId) {
    return NextResponse.json(
      { error: 'Missing required query param: workspace_id' },
      { status: 400 },
    );
  }

  const { data, error: queryError } = await supabase
    .from('jobs')
    .select('*')
    .eq('workspace_id', workspaceId)
    .in('status', ['queued', 'running'])
    .eq('dismissed', false)
    .order('created_at', { ascending: false })
    .limit(20);

  if (queryError) {
    console.error('[GET /api/jobs] query error', queryError);
    return NextResponse.json({ error: 'Failed to fetch jobs' }, { status: 500 });
  }

  console.log(`[GET /api/jobs] workspace=${workspaceId} returned=${data?.length ?? 0} jobs`);
  return NextResponse.json(data as JobRow[]);
}
