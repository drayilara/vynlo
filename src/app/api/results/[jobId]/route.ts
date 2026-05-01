import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createServiceClient } from '@/lib/supabase/service';
import { signStorageUrl } from '@/lib/supabase/sign-url';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ jobId: string }> },
) {
  const { jobId } = await params;

  // Auth
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const service = createServiceClient();

  // Fetch job and verify ownership
  const { data: job, error: jobError } = await service
    .from('jobs')
    .select('id, workspace_id, result_urls, result_type, status, cover_urls')
    .eq('id', jobId)
    .single();

  if (jobError || !job) {
    return NextResponse.json({ error: 'Job not found' }, { status: 404 });
  }

  const coverUrlsRaw: string[] = job.cover_urls ?? [];

  // Verify user owns the workspace
  const { data: workspace } = await service
    .from('workspaces')
    .select('id')
    .eq('id', job.workspace_id)
    .eq('created_by', user.id)
    .single();

  if (!workspace) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  // Sign result URLs and cover URLs in parallel
  const [urls, coverUrls] = await Promise.all([
    job.result_urls?.length
      ? Promise.all(job.result_urls.map((u: string) => signStorageUrl(u, service)))
      : Promise.resolve([]),
    coverUrlsRaw.length
      ? Promise.all(coverUrlsRaw.map((u: string) => signStorageUrl(u, service)))
      : Promise.resolve([]),
  ]);

  return NextResponse.json({
    urls: urls.filter(Boolean),
    cover_urls: coverUrls.filter(Boolean),
    result_type: job.result_type,
  });
}
