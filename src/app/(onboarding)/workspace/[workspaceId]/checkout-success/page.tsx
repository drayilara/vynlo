'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { useWorkspace } from '@/lib/workspace/WorkspaceProvider'
import { useAuth } from '@/lib/auth/AuthProvider'
import { useBillingState } from '@/lib/billing/use-billing-state'
import { PLANS, TRIAL_PRICE } from '@/lib/billing/plans'
import { trackMeta, identifyUser } from '@/lib/meta-pixel'
import { readHandoff, ensureVideoScript } from '@/lib/activation/handoff'

type Phase = 'polling' | 'success' | 'timeout'

const POLL_INTERVAL = 3_000
const TIMEOUT_MS = 120_000
const SUCCESS_REDIRECT_MS = 3_000

export default function CheckoutSuccessPage() {
  const { workspaceId } = useWorkspace()
  const { user } = useAuth()
  const router = useRouter()
  const [phase, setPhase] = useState<Phase>('polling')
  const [hasHandoff, setHasHandoff] = useState(false)
  const startRef = useRef(Date.now())
  const firedRef = useRef(false)

  const { state, error } = useBillingState(
    workspaceId,
    phase === 'polling' ? { refreshInterval: POLL_INTERVAL } : undefined,
  )

  // Activation handoff — pre-warm the video-script generation during the
  // payment-polling wait so the studio setup is near-instant on arrival.
  useEffect(() => {
    const record = readHandoff()
    if (!record) return
    setHasHandoff(true)
    void ensureVideoScript(record).catch(() => {})
  }, [])

  // Check for resolution or timeout.
  // Every user now has a free trial row, so `trial_active` alone no longer proves
  // payment — the `co` param scopes what state counts as success for this purchase.
  useEffect(() => {
    if (phase !== 'polling') return

    const co = new URLSearchParams(window.location.search).get('co')
    const trialPaid = state?.type === 'trial_active' && state.trial.kind === 'paid'
    const succeeded =
      co === 'trial' ? trialPaid :
      co === 'plan' ? state?.type === 'active' :
      state?.type === 'active' || trialPaid

    if (succeeded) {
      setPhase('success')
    }

    // If auth keeps failing for 15s, treat as timeout so user isn't stuck
    if (error && Date.now() - startRef.current > 15_000) {
      setPhase('timeout')
    }

    if (Date.now() - startRef.current > TIMEOUT_MS) {
      setPhase('timeout')
    }
  }, [phase, state, error])

  // ── Meta Pixel: fire StartTrial or Subscribe once payment confirms ──
  // The `co` query param (set by the checkout route) identifies what was bought, so a
  // returning credit-pack/renewal buyer (also state 'active') does NOT re-fire Subscribe.
  // Pack purchases are tracked server-side as a Purchase event instead. Value + content
  // come from server-truth billing state; the event_id is a stable purchase id for dedup.
  useEffect(() => {
    if (firedRef.current || phase !== 'polling') return
    const co = new URLSearchParams(window.location.search).get('co')

    if (co === 'trial' && state?.type === 'trial_active' && state.trial.kind === 'paid') {
      if (user?.email) identifyUser(user.email, user.id)
      trackMeta(
        'StartTrial',
        { content_name: 'trial', value: TRIAL_PRICE, currency: 'USD' },
        `starttrial:${workspaceId}`,
      )
      firedRef.current = true
    } else if (co === 'plan' && state?.type === 'active') {
      if (user?.email) identifyUser(user.email, user.id)
      const sub = state.sub
      const plan = PLANS.find(p => p.name === sub.plan)
      const value = plan ? plan[sub.interval].price : 0
      if (value === 0) {
        console.warn('[meta-pixel] Subscribe computed value 0', { plan: sub.plan, interval: sub.interval })
      }
      trackMeta(
        'Subscribe',
        { content_name: `${sub.plan}_${sub.interval}`, value, currency: 'USD' },
        `subscribe:${sub.polar_subscription_id}`,
      )
      firedRef.current = true
    }
  }, [phase, state, user, workspaceId])

  // Redirect to the studio after success — when an activation handoff is
  // pending, the studio finishes setting up the user's ad on arrival.
  useEffect(() => {
    if (phase !== 'success') return
    const t = setTimeout(() => {
      router.replace(`/workspace/${workspaceId}/studio`)
    }, SUCCESS_REDIRECT_MS)
    return () => clearTimeout(t)
  }, [phase, router, workspaceId])

  return (
    <div className="activate" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
      <div className="activate__header">
        <span className="activate__logo">V<span style={{ color: 'var(--accent)' }}>y</span>nlo</span>
      </div>
      <div className="activation-pending">
        {phase === 'polling' ? (
          <>
            <span className="material-symbols-outlined activation-pending__lock">lock</span>
            <p className="activation-pending__heading">Please hang tight</p>
            <p className="activation-pending__text">We are processing your payment...</p>
            <div className="activation-pending__spinner" />
          </>
        ) : phase === 'success' ? (
          <>
            <span className="material-symbols-outlined" style={{ fontSize: 40, color: 'var(--accent)' }}>check_circle</span>
            <p className="activation-pending__success">You're all set!</p>
            <p className="activation-pending__text">{hasHandoff ? 'Taking you to your ad...' : 'Redirecting you now...'}</p>
          </>
        ) : (
          <>
            <span className="material-symbols-outlined" style={{ fontSize: 40, color: 'var(--muted)' }}>schedule</span>
            <p className="activation-pending__heading">Taking longer than expected</p>
            <p className="activation-pending__text">
              Your payment was received — please contact support if your credits don't appear within a few minutes.
            </p>
            <a
              href={`/workspace/${workspaceId}/${hasHandoff ? 'studio' : 'home'}`}
              style={{
                marginTop: 8,
                padding: '10px 20px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--surface-high)',
                color: 'var(--fg)',
                fontSize: '13px',
                fontWeight: 500,
                textDecoration: 'none',
              }}
            >
              {hasHandoff ? 'Go to studio' : 'Go to home'}
            </a>
          </>
        )}
      </div>
    </div>
  )
}
