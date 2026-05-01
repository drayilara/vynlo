'use client'

import { useState, useEffect, useCallback } from 'react'
import { useBillingState } from './use-billing-state'
import { getWorkspaceId } from '@/app/(app)/studio/_lib/workspace'

// ─── Modal state ────────────────────────────────────────

export type BillingModalState =
  | null
  | { type: 'buy_credits'; shortfall?: number }
  | { type: 'plan_selection'; context: 'resubscribe' | 'trial_ended' }

// ─── Hook ───────────────────────────────────────────────

export function useBillingModal() {
  const [workspaceId, setWorkspaceId] = useState<string | null>(null)
  const [modalState, setModalState] = useState<BillingModalState>(null)

  useEffect(() => {
    getWorkspaceId().then(setWorkspaceId).catch(() => {})
  }, [])

  const { state: billingState, balance, isLoading, mutate } = useBillingState(workspaceId)

  const close = useCallback(() => setModalState(null), [])

  const openBuyCredits = useCallback((shortfall?: number) => {
    setModalState({ type: 'buy_credits', shortfall })
  }, [])


  /**
   * Gate generation behind billing state + credit balance.
   * If allowed, calls generateFn. Otherwise opens the appropriate modal.
   */
  const checkAndGenerate = useCallback((creditCost: number, generateFn: () => void) => {
    if (!billingState || isLoading) return

    // No billing → redirect to /activate
    if (billingState.type === 'none') {
      window.location.href = `/workspace/${workspaceId}/activate`
      return
    }

    // Revoked → resubscribe
    if (billingState.type === 'revoked') {
      setModalState({ type: 'plan_selection', context: 'resubscribe' })
      return
    }

    // Trial locked → trial ended
    if (billingState.type === 'trial_locked') {
      setModalState({ type: 'plan_selection', context: 'trial_ended' })
      return
    }

    // Has access — check credits
    if (balance < creditCost) {
      setModalState({ type: 'buy_credits', shortfall: creditCost - balance })
      return
    }

    // All clear
    generateFn()
  }, [billingState, balance, isLoading, workspaceId])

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
