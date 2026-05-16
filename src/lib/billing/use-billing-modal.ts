'use client'

import { useState, useEffect, useCallback } from 'react'
import { useBillingState } from './use-billing-state'
import { getWorkspaceId } from '@/app/(app)/studio/_lib/workspace'

// ─── Modal state ────────────────────────────────────────

export type BillingModalState =
  | null
  | { type: 'buy_credits'; shortfall?: number }
  | { type: 'plan_selection'; context: 'resubscribe' | 'trial_ended' | 'insufficient_credits' }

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

  const close = useCallback(() => setModalState(null), [])

  const openBuyCredits = useCallback((shortfall?: number) => {
    // Trial users can't buy credit packs — route to plan selection
    if (isTrialActive) {
      setModalState({ type: 'plan_selection', context: 'insufficient_credits' })
      return
    }
    setModalState({ type: 'buy_credits', shortfall })
  }, [isTrialActive])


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
        setModalState({ type: 'plan_selection', context: 'insufficient_credits' })
      } else {
        setModalState({ type: 'buy_credits', shortfall: creditCost - balance })
      }
      return
    }

    // All clear
    generateFn()
  }, [billingType, isTrialActive, balance, isLoading, workspaceId])

  return {
    modalState,
    billingState,
    balance,
    isLoading,
    workspaceId,
    close,
    openBuyCredits,
    checkAndGenerate,
    refreshBilling: mutate,
  }
}
