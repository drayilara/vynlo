import { createServiceClient } from '@/lib/supabase/service'
import type { Subscription, TrialCredit, BillingState } from './types'

// ─── getActiveSub ────────────────────────────────────────
// Returns the current active subscription for a workspace.
// "Active" means: status is active/past_due, or canceled but period hasn't ended.

export async function getActiveSub(workspaceId: string): Promise<Subscription | null> {
  const db = createServiceClient()
  const now = new Date().toISOString()

  const { data } = await db
    .from('subscriptions')
    .select('*')
    .eq('workspace_id', workspaceId)
    .or(
      `status.in.(active,past_due),` +
      `and(status.eq.canceled,current_period_end.gt.${now})`
    )
    .order('created_at', { ascending: false })
    .limit(1)
    .single()

  return (data as Subscription) ?? null
}

// ─── getBillingState ─────────────────────────────────────
// Single call that resolves the workspace's current billing state.
// Used for routing decisions: which modal to show, whether to redirect to /activate.

export async function getBillingState(workspaceId: string): Promise<BillingState> {
  const db = createServiceClient()

  const [subResult, trialResult] = await Promise.all([
    db.from('subscriptions')
      .select('*')
      .eq('workspace_id', workspaceId)
      .not('status', 'eq', 'archived')
      .order('created_at', { ascending: false })
      .limit(1)
      .single(),
    db.from('trial_credits')
      .select('*')
      .eq('workspace_id', workspaceId)
      .single(),
  ])

  const sub = subResult.data as Subscription | null
  const trial = trialResult.data as TrialCredit | null

  if (sub?.status === 'active')   return { type: 'active', sub }
  if (sub?.status === 'past_due') return { type: 'past_due', sub }
  if (sub?.status === 'canceled' && new Date(sub.current_period_end) > new Date()) {
    return { type: 'canceled', sub, accessUntil: new Date(sub.current_period_end) }
  }
  if (sub?.status === 'revoked')  return { type: 'revoked' }
  if (trial?.status === 'active') return { type: 'trial_active', trial }
  if (trial?.status === 'locked') return { type: 'trial_locked', trial }
  return { type: 'none' }
}

// ─── getEffectiveBalance ─────────────────────────────────
// Wallet balance + trial credits (active or locked). Redeemed excluded (already in wallet).

export async function getEffectiveBalance(workspaceId: string): Promise<number> {
  const db = createServiceClient()

  const [walletResult, trialResult] = await Promise.all([
    db.from('wallets')
      .select('balance, reserved')
      .eq('workspace_id', workspaceId)
      .single(),
    db.from('trial_credits')
      .select('credits, status')
      .eq('workspace_id', workspaceId)
      .single(),
  ])

  const walletBalance = walletResult.data?.balance ?? 0
  const walletReserved = walletResult.data?.reserved ?? 0
  const available = walletBalance - walletReserved

  const trialStatus = trialResult.data?.status
  const trialCredits = trialStatus === 'active' || trialStatus === 'locked'
    ? (trialResult.data!.credits ?? 0)
    : 0

  return available + trialCredits
}
