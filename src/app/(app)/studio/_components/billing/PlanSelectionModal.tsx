'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Modal, ModalTitle } from '../ui/Modal'
import { IntervalToggle } from './IntervalToggle'
import { PLANS, PLAN_FEATURES } from '@/lib/billing/plans'
import { toast } from 'sonner'
import { useAuth } from '@/lib/auth/AuthProvider'
import { trackMeta, identifyUser } from '@/lib/meta-pixel'
import type { PlanInterval, PlanName } from '@/lib/billing/types'

interface PlanSelectionModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  context: 'resubscribe' | 'trial_ended' | 'insufficient_credits'
  lockedCredits?: number
  workspaceId?: string | null
}

const RESUME_LABELS: Record<PlanName, string> = {
  starter: 'Resume Starter',
  growth: 'Resume Growth',
  scale: 'Resume Scale',
}

const START_LABELS: Record<PlanName, string> = {
  starter: 'Start with Starter',
  growth: 'Start with Growth',
  scale: 'Start with Scale',
}

export function PlanSelectionModal({ open, onOpenChange, context, lockedCredits, workspaceId }: PlanSelectionModalProps) {
  const { user } = useAuth()
  const [interval, setInterval] = useState<PlanInterval>('yearly')
  const [loading, setLoading] = useState(false)

  async function handleSelect(productId: string) {
    // Meta Pixel: browser InitiateCheckout sharing one event_id with the server CAPI event.
    if (user?.email) identifyUser(user.email, user.id)
    const plan = PLANS.find(p => p[interval].productId === productId)
    const eventId = crypto.randomUUID()
    trackMeta('InitiateCheckout', plan
      ? { content_name: `${plan.name}_${interval}`, value: plan[interval].price, currency: 'USD' }
      : { content_name: productId }, eventId)

    setLoading(true)
    try {
      const res = await fetch('/api/billing/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId, workspaceId, eventId }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        toast.error(err.error ?? 'Something went wrong. Please try again.')
        return
      }
      const data = await res.json()
      if (data.url) {
        window.location.href = data.url
      }
    } catch {
      toast.error('Network error. Please check your connection and try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal open={open} onOpenChange={onOpenChange} width={820}>
      <ModalTitle className="vc-modal__title">
        {context === 'trial_ended' ? 'Trial ended'
          : context === 'insufficient_credits' ? 'Not enough credits'
          : 'Welcome back'}
      </ModalTitle>

      <p className="vc-modal__subtitle">
        {context === 'trial_ended'
          ? 'Subscribe to unlock generation and keep your credits.'
          : context === 'insufficient_credits'
          ? 'Subscribe to a plan for more credits and keep creating.'
          : 'Choose a plan to get back to creating.'}
      </p>

      {context === 'trial_ended' && lockedCredits != null && lockedCredits > 0 ? (
        <div className="billing-banner billing-banner--success" style={{ marginBottom: 16 }}>
          Your {lockedCredits} remaining trial credits will be added to your wallet when you subscribe.
        </div>
      ) : null}

      <div className="vc-modal__body" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
        <IntervalToggle value={interval} onChange={(v) => { if (v !== 'trial') setInterval(v) }} />

        <div className="plan-grid">
          {PLANS.map(plan => {
            const tier = plan[interval]
            const isFeatured = plan.name === 'growth'

            const feat = PLAN_FEATURES[plan.name]
            const mult = interval === 'yearly' ? 12 : 1

            return (
              <div key={plan.name} className="plan-card" data-featured={isFeatured || undefined}>
                {isFeatured && <span className="plan-card__badge">Most popular</span>}
                <span className="plan-card__name">{plan.name}</span>

                <div className="plan-card__price">
                  <span className="plan-card__amount">${tier.price}</span>
                  <span className="plan-card__period">/{interval === 'monthly' ? 'mo' : 'yr'}</span>
                </div>

                {interval === 'yearly' && 'savings' in tier ? (
                  <div className="plan-card__savings">Save ${tier.savings}/yr</div>
                ) : null}

                <div className="plan-card__outputs">
                  ~{feat.videosPerMonth * mult} videos · ~{feat.imagesPerMonth * mult} images
                </div>

                <button
                  type="button"
                  className="plan-card__cta"
                  data-featured={isFeatured || undefined}
                  disabled={loading}
                  onClick={() => handleSelect(tier.productId)}
                >
                  {context === 'insufficient_credits' ? START_LABELS[plan.name] : RESUME_LABELS[plan.name]}
                </button>
              </div>
            )
          })}
        </div>

        <Link href={`/workspace/${workspaceId}/activate`} className="plan-grid__compare-link">
          Compare all features <span className="material-symbols-outlined" style={{ fontSize: 16 }}>arrow_forward</span>
        </Link>
      </div>
    </Modal>
  )
}
