'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useWorkspace } from '@/lib/workspace/WorkspaceProvider'
import { useAuth } from '@/lib/auth/AuthProvider'
import { PLANS } from '@/lib/billing/plans'
import { IntervalToggle } from '@/app/(app)/studio/_components/billing/IntervalToggle'
import { toast } from 'sonner'
import { trackMeta, identifyUser } from '@/lib/meta-pixel'
import type { PlanInterval, PlanName } from '@/lib/billing/types'
import { FAQ_ITEMS } from '@/lib/billing/faq'

const CTA_LABELS: Record<PlanName, string> = {
  starter: 'Start creating',
  growth: 'Start with Growth',
  scale: 'Start with Scale',
}

export default function ComparePlansPage() {
  const { workspaceId } = useWorkspace()
  const { user } = useAuth()
  const [interval, setInterval] = useState<PlanInterval>('yearly')
  const [checkoutLoading, setCheckoutLoading] = useState(false)
  const [openFaq, setOpenFaq] = useState<number | null>(null)

  async function handleCheckout(productId: string) {
    // Meta Pixel: browser InitiateCheckout sharing one event_id with the server CAPI event.
    if (user?.email) identifyUser(user.email, user.id)
    const plan = PLANS.find(p => p[interval].productId === productId)
    const eventId = crypto.randomUUID()
    trackMeta('InitiateCheckout', plan
      ? { content_name: `${plan.name}_${interval}`, value: plan[interval].price, currency: 'USD' }
      : { content_name: productId }, eventId)

    setCheckoutLoading(true)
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
      setCheckoutLoading(false)
    }
  }

  return (
    <div className="activate">
      {/* Logo header */}
      <div className="activate__header">
        <Link href={`/workspace/${workspaceId}/home`} className="activate__logo">V<span style={{ color: 'var(--accent)' }}>y</span>nlo</Link>
      </div>

      <div className="activate__content">
        <h1 className="activate__heading">Compare plans</h1>
        <p className="activate__sub">
          Find the right plan for your content needs.
        </p>

        <p className="activate__social-proof">Trusted by 500+ brands creating ads with AI</p>

        <div className="activate__plans">
          <IntervalToggle value={interval} onChange={setInterval} />

          <div className="activate__plan-grid">
            {PLANS.map(plan => {
              const tier = plan[interval]
              const feat = plan.features
              const isFeatured = plan.name === 'growth'

              return (
                <div key={plan.name} className="activate__plan-card" data-featured={isFeatured || undefined}>
                  {isFeatured && <span className="activate__plan-badge">Most popular</span>}

                  <span className="activate__plan-name">{plan.name}</span>
                  <span className="activate__plan-bestfor">{feat.bestFor}</span>

                  <div className="activate__plan-price">
                    <span className="activate__plan-amount">${tier.price}</span>
                    <span className="activate__plan-period">/{interval === 'monthly' ? 'mo' : 'yr'}</span>
                  </div>

                  {interval === 'yearly' && 'monthlyEquiv' in tier ? (
                    <div className="activate__plan-equiv">
                      <span>${tier.monthlyEquiv}/mo</span>
                      <span className="activate__plan-savings">Save ${tier.savings}/yr</span>
                    </div>
                  ) : (
                    <div className="activate__plan-equiv">
                      <span className="activate__plan-loss">You lose ${plan.yearly.savings}/yr vs annual</span>
                    </div>
                  )}

                  <span className="activate__plan-credits">
                    {tier.credits.toLocaleString()} credits/{interval === 'monthly' ? 'mo' : 'yr'} · ~{feat.videosPerMonth * (interval === 'yearly' ? 12 : 1)} videos · ~{feat.imagesPerMonth * (interval === 'yearly' ? 12 : 1)} images
                  </span>

                  <div className="activate__plan-features">
                    <div className="activate__plan-feature">
                      <span className="material-symbols-outlined activate__plan-check">check</span>
                      <span>{feat.seats === '1' ? `${feat.seats} team seat` : `${feat.seats} team seats`} <span className="activate__plan-soon">coming soon</span></span>
                    </div>
                    <div className="activate__plan-feature">
                      <span className="material-symbols-outlined activate__plan-check">check</span>
                      <span>All 50+ AI actors</span>
                    </div>
                    <div className="activate__plan-feature">
                      <span className="material-symbols-outlined activate__plan-check">check</span>
                      <span>Commercial license</span>
                    </div>
                    <div className="activate__plan-feature">
                      <span className="material-symbols-outlined activate__plan-check">check</span>
                      <span>Credits never expire</span>
                    </div>
                    <div className="activate__plan-feature" data-disabled={!feat.batchGeneration || undefined}>
                      <span className="material-symbols-outlined activate__plan-check">{feat.batchGeneration ? 'check' : 'close'}</span>
                      <span>Batch generation</span>
                    </div>
                    <div className="activate__plan-feature" data-disabled={!feat.priorityGeneration || undefined}>
                      <span className="material-symbols-outlined activate__plan-check">{feat.priorityGeneration ? 'check' : 'close'}</span>
                      <span>Priority generation</span>
                    </div>
                    <div className="activate__plan-feature">
                      <span className="material-symbols-outlined activate__plan-check">support_agent</span>
                      <span>{feat.support}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="activate__plan-cta"
                    data-featured={isFeatured || undefined}
                    disabled={checkoutLoading}
                    onClick={() => handleCheckout(tier.productId)}
                  >
                    {CTA_LABELS[plan.name]}
                  </button>
                </div>
              )
            })}
          </div>
        </div>

        {/* FAQ */}
        <div className="activate__faq">
          <h2 className="activate__faq-heading">Frequently asked questions</h2>
          {FAQ_ITEMS.map((item, i) => (
            <div
              key={item.q}
              className="activate__faq-item"
              data-open={openFaq === i || undefined}
            >
              <button
                type="button"
                className="activate__faq-trigger"
                onClick={() => setOpenFaq(openFaq === i ? null : i)}
              >
                {item.q}
                <span className="activate__faq-icon material-symbols-outlined">add</span>
              </button>
              {openFaq === i ? (
                <p className="activate__faq-answer">{item.a}</p>
              ) : null}
            </div>
          ))}
        </div>

        {/* Support */}
        <div className="activate__support">
          <p className="activate__support-text">Have questions? We're here to help.</p>
          <button
            type="button"
            className="activate__support-btn"
            onClick={() => window.$crisp?.push(['do', 'chat:open'])}
          >
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>chat</span>
            Talk to us
          </button>
        </div>
      </div>
    </div>
  )
}
