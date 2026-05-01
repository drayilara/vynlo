'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/lib/auth/AuthProvider'
import { useBillingState } from '@/lib/billing/use-billing-state'
import { getWorkspaceId } from '@/app/(app)/studio/_lib/workspace'

declare global {
  interface Window {
    $crisp: unknown[]
  }
}

/**
 * Pushes user + billing context into the active Crisp session.
 * Renders nothing — drop inside any layout that has AuthProvider.
 */
export function CrispIdentify() {
  const { user } = useAuth()
  const [workspaceId, setWorkspaceId] = useState<string | null>(null)
  const { state: billing, balance } = useBillingState(workspaceId)

  useEffect(() => {
    let cancelled = false
    if (user) {
      getWorkspaceId().then(id => { if (!cancelled) setWorkspaceId(id) }).catch(() => {})
    }
    return () => { cancelled = true }
  }, [user])

  useEffect(() => {
    if (!user?.email || !window.$crisp) return

    window.$crisp.push(['set', 'user:email', [user.email]])

    if (user.user_metadata?.full_name) {
      window.$crisp.push(['set', 'user:nickname', [user.user_metadata.full_name]])
    }
  }, [user])

  useEffect(() => {
    if (!workspaceId || !billing || !window.$crisp) return

    const sub = 'sub' in billing ? billing.sub : null

    const data: [string, string | number][] = [
      ['workspace_id', workspaceId],
      ['billing_state', billing.type],
      ['credit_balance', balance],
      ['plan', sub?.plan ?? 'none'],
      ['interval', sub?.interval ?? 'none'],
    ]

    window.$crisp.push(['set', 'session:data', [data]])
  }, [workspaceId, billing, balance])

  return null
}
