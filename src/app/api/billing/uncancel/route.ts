import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { polar } from '@/lib/billing/polar'
import { getActiveSub } from '@/lib/billing/queries'

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { workspaceId } = await req.json()
  if (!workspaceId) {
    return NextResponse.json({ error: 'Missing workspaceId' }, { status: 400 })
  }

  const sub = await getActiveSub(workspaceId)
  if (!sub || sub.status !== 'canceled') {
    return NextResponse.json({ error: 'No canceled subscription to reactivate' }, { status: 404 })
  }

  await polar.subscriptions.update({
    id: sub.polar_subscription_id,
    subscriptionUpdate: { cancelAtPeriodEnd: false },
  })

  const db = createServiceClient()
  await db.from('subscriptions')
    .update({ status: 'active', updated_at: new Date().toISOString() })
    .eq('polar_subscription_id', sub.polar_subscription_id)

  return NextResponse.json({ reactivated: true })
}
