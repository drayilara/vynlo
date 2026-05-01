import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getBalance } from '@/lib/credits-engine';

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

  const wallet = await getBalance(workspaceId);
  return NextResponse.json(wallet);
}
