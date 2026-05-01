'use client';

import { createClient } from '@/lib/supabase/client';

/** Resolve workspace ID for the current user (cached per session, keyed by user). */
let cachedWorkspaceId: string | null = null;
let cachedForUserId: string | null = null;

export async function getWorkspaceId(): Promise<string> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  if (cachedWorkspaceId && cachedForUserId === user.id) return cachedWorkspaceId;

  const { data } = await supabase
    .from('workspaces')
    .select('id')
    .eq('created_by', user.id)
    .limit(1)
    .single();

  if (!data) throw new Error('No workspace found');
  cachedWorkspaceId = data.id;
  cachedForUserId = user.id;
  return data.id;
}
