'use client';

import useSWR from 'swr';
import { createClient } from '@/lib/supabase/client';
import { getWorkspaceId } from './workspace';
import { devFlags } from '@/lib/dev-flags';

async function fetchHasAssets(): Promise<boolean> {
  const workspaceId = await getWorkspaceId();
  const supabase = createClient();
  const { data } = await supabase
    .from('jobs')
    .select('id')
    .eq('workspace_id', workspaceId)
    .eq('status', 'succeeded')
    .limit(1)
    .maybeSingle();

  return !!data;
}

export function useHasAssets() {
  const FORCE_NO_ASSETS = devFlags.forceNoAssets;

  const { data: hasAssets, isLoading } = useSWR('has-assets', fetchHasAssets, {
    revalidateOnFocus: false,
    dedupingInterval: 60_000,
  });

  if (FORCE_NO_ASSETS) {
    return { hasAssets: false, loading: false };
  }

  return { hasAssets: hasAssets ?? false, loading: isLoading };
}
