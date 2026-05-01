import { getActiveSub, getEffectiveBalance } from './queries'
import { createServiceClient } from '@/lib/supabase/service'
import type { GenerationGateResult } from './types'

export type BillingMode = 'wallet' | 'trial'

export async function hasBillingAccess(workspaceId: string): Promise<boolean> {
  const db = createServiceClient()

  const [sub, trial] = await Promise.all([
    getActiveSub(workspaceId),
    db.from('trial_credits')
      .select('status')
      .eq('workspace_id', workspaceId)
      .eq('status', 'active')
      .single(),
  ])

  return !!sub || !!trial.data
}

export async function getBillingMode(workspaceId: string): Promise<BillingMode> {
  const sub = await getActiveSub(workspaceId)
  if (sub) return 'wallet'
  return 'trial'
}

export async function canGenerate(
  workspaceId: string,
  creditCost: number,
): Promise<GenerationGateResult> {
  const db = createServiceClient()

  const [sub, trialResult] = await Promise.all([
    getActiveSub(workspaceId),
    db.from('trial_credits')
      .select('status, credits')
      .eq('workspace_id', workspaceId)
      .single(),
  ])

  const trial = trialResult.data

  const hasAccess = !!sub || trial?.status === 'active'

  if (!hasAccess) {
    if (trial?.status === 'locked') {
      return { allowed: false, reason: 'trial_locked', modal: 'trial_ended' }
    }
    return { allowed: false, reason: 'no_access', modal: 'subscription_required' }
  }

  const balance = await getEffectiveBalance(workspaceId)

  if (balance < creditCost) {
    return {
      allowed: false,
      reason: 'insufficient_credits',
      modal: 'top_up_required',
      shortfall: creditCost - balance,
    }
  }

  return { allowed: true }
}
