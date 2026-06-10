'use client'

import { useState, useEffect, useCallback } from 'react'
import { toast } from 'sonner'
import { useBillingState } from './use-billing-state'
import { isModelAllowedForFreeTrial } from './entitlements'
import { getWorkspaceId } from '@/app/(app)/studio/_lib/workspace'

// ─── Modal state ────────────────────────────────────────

export type BillingModalState =
  | null
  | { type: 'buy_credits'; shortfall?: number }
  | { type: 'plan_selection'; context: 'resubscribe' | 'trial_ended' | 'insufficient_credits' }
  | { type: 'free_credits_exhausted' }

// ─── Hook ───────────────────────────────────────────────

export function useBillingModal() {
  const [workspaceId, setWorkspaceId] = useState<string | null>(null)
  const [modalState, setModalState] = useState<BillingModalState>(null)

  useEffect(() => {
    getWorkspaceId().then(setWorkspaceId).catch(() => {})
  }, [])

  const { state: billingState, balance, isLoading, mutate } = useBillingState(workspaceId)

  // Derive primitive flags to avoid object-reference deps in callbacks
  const billingType = billingState?.type ?? null
  const isTrialActive = billingType === 'trial_active'
  const trialKind =
    billingState?.type === 'trial_active' || billingState?.type === 'trial_locked'
      ? billingState.trial.kind
      : null

  const close = useCallback(() => setModalState(null), [])

  /**
   * Free-trial model gate. Returns true when the model may be used; otherwise
   * shows the upgrade toast and returns false. Run this BEFORE the credit gate
   * so a locked model never surfaces as "not enough credits".
   */
  const checkModelAllowed = useCallback((modelId: string): boolean => {
    if (trialKind !== 'free' || isModelAllowedForFreeTrial(modelId)) return true
    toast("This model isn't available on the free trial", {
      description: 'Unlock every model with the $5 trial or a plan.',
      action: {
        label: 'Upgrade',
        onClick: () => { window.location.href = `/workspace/${workspaceId}/activate` },
      },
    })
    return false
  }, [trialKind, workspaceId])

  const openBuyCredits = useCallback((shortfall?: number) => {
    // Trial users can't buy credit packs. Free kind → /activate ($5 trial + plans
    // both live there); paid kind → plan selection (their trial is used).
    if (isTrialActive) {
      if (trialKind === 'free') {
        window.location.href = `/workspace/${workspaceId}/activate`
        return
      }
      setModalState({ type: 'plan_selection', context: 'insufficient_credits' })
      return
    }
    setModalState({ type: 'buy_credits', shortfall })
  }, [isTrialActive, trialKind, workspaceId])


  /**
   * Gate generation behind billing state + credit balance.
   * If allowed, calls generateFn. Otherwise opens the appropriate modal.
   */
  const checkAndGenerate = useCallback((creditCost: number, generateFn: () => void) => {
    if (!billingType || isLoading) return

    // No billing → redirect to /activate
    if (billingType === 'none') {
      window.location.href = `/workspace/${workspaceId}/activate`
      return
    }

    // Revoked → resubscribe
    if (billingType === 'revoked') {
      setModalState({ type: 'plan_selection', context: 'resubscribe' })
      return
    }

    // Trial locked → trial ended
    if (billingType === 'trial_locked') {
      setModalState({ type: 'plan_selection', context: 'trial_ended' })
      return
    }

    // Has access — check credits
    if (balance < creditCost) {
      if (isTrialActive) {
        // Free kind still has the $5 trial available; paid kind gets plans only
        setModalState(
          trialKind === 'free'
            ? { type: 'free_credits_exhausted' }
            : { type: 'plan_selection', context: 'insufficient_credits' },
        )
      } else {
        setModalState({ type: 'buy_credits', shortfall: creditCost - balance })
      }
      return
    }

    // All clear
    generateFn()
  }, [billingType, isTrialActive, trialKind, balance, isLoading, workspaceId])

  return {
    modalState,
    billingState,
    balance,
    isLoading,
    workspaceId,
    trialKind,
    close,
    openBuyCredits,
    checkAndGenerate,
    checkModelAllowed,
    refreshBilling: mutate,
  }
}
