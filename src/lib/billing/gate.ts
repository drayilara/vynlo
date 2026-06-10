import { getActiveSub, getEffectiveBalance } from './queries'
import { createServiceClient } from '@/lib/supabase/service'
import { isModelAllowedForFreeTrial } from './entitlements'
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
  modelId?: string,
): Promise<GenerationGateResult> {
  const db = createServiceClient()

  const [sub, trialResult] = await Promise.all([
    getActiveSub(workspaceId),
    db.from('trial_credits')
      .select('status, credits, kind')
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

  // Free starter credits are restricted to the allowlisted models
  const onFreeTrial = !sub && trial?.status === 'active' && trial.kind === 'free'
  if (onFreeTrial && modelId && !isModelAllowedForFreeTrial(modelId)) {
    return { allowed: false, reason: 'model_locked', modal: 'upgrade_required' }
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

/**
 * Voice tools (ElevenLabs TTS / voice changer) spend vendor money directly with
 * no per-use credit charge — free-trial users don't get them.
 */
export async function canUseVoiceTools(userId: string): Promise<boolean> {
  const db = createServiceClient()

  const { data: ws } = await db
    .from('workspaces')
    .select('id')
    .eq('created_by', userId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (!ws) return false

  const [sub, trialResult] = await Promise.all([
    getActiveSub(ws.id),
    db.from('trial_credits')
      .select('status, kind')
      .eq('workspace_id', ws.id)
      .single(),
  ])

  if (sub) return true
  return trialResult.data?.status === 'active' && trialResult.data.kind === 'paid'
}
