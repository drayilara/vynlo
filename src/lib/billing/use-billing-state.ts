'use client'

import useSWR, { mutate as globalMutate } from 'swr'
import type { BillingState } from './types'
import { devFlags } from '@/lib/dev-flags'
import { getWorkspaceId } from '@/app/(app)/studio/_lib/workspace'

const fetcher = async (url: string) => {
  const r = await fetch(url)
  if (!r.ok) throw new Error(`billing state fetch failed: ${r.status}`)
  return r.json()
}

function billingStateKey(wsId: string) {
  return `/api/billing/state?workspace_id=${wsId}`
}

export interface BillingStateData {
  state: BillingState
  balance: number
}

/**
 * SWR hook for billing state + effective balance.
 * No auto-refresh by default — callers that need polling pass refreshInterval via swrConfig.
 */
export function useBillingState(
  workspaceId: string | null,
  swrConfig?: { refreshInterval?: number },
) {
  const FORCE_TRIAL = devFlags.forceTrial;

  const { data, mutate, isLoading, error } = useSWR<BillingStateData>(
    workspaceId ? billingStateKey(workspaceId) : null,
    fetcher,
    swrConfig,
  )

  if (FORCE_TRIAL) {
    return {
      state: {
        type: 'trial_active' as const,
        trial: {
          workspace_id: workspaceId ?? '',
          credits: 50,
          status: 'active' as const,
          first_video_generated: false,
          expires_at: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString(),
          redeemed_at: null,
          created_at: new Date().toISOString(),
        },
      },
      balance: 50,
      isLoading: false,
      error: undefined,
      mutate,
    };
  }

  return {
    state: data?.state ?? null,
    balance: data?.balance ?? 0,
    isLoading,
    error,
    mutate,
  }
}

/**
 * Revalidates the billing state cache without subscribing.
 * Call after mutations (cancel, uncancel, plan change) to refresh UI.
 */
export async function refreshBillingStateCache() {
  try {
    const wsId = await getWorkspaceId()
    await globalMutate(billingStateKey(wsId))
  } catch {
    // Not authenticated — ignore
  }
}
