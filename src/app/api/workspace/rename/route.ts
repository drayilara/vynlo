import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { workspaceId, name } = await req.json()
  if (!workspaceId || !name?.trim()) {
    return NextResponse.json({ error: 'Missing workspaceId or name' }, { status: 400 })
  }

  // Verify the user owns this workspace
  const db = createServiceClient()
  const { data: ws } = await db
    .from('workspaces')
    .select('id')
    .eq('id', workspaceId)
    .eq('created_by', user.id)
    .single()

  if (!ws) {
    return NextResponse.json({ error: 'Workspace not found' }, { status: 404 })
  }

  const { error } = await db
    .from('workspaces')
    .update({ workspace_name: name.trim() })
    .eq('id', workspaceId)

  if (error) {
    return NextResponse.json({ error: 'Could not update workspace name' }, { status: 500 })
  }

  return NextResponse.json({ ok: true })
}
