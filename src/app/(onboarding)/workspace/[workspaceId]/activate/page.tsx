'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/lib/auth/AuthProvider'
import { useWorkspace } from '@/lib/workspace/WorkspaceProvider'
import { useBillingState } from '@/lib/billing/use-billing-state'
import { PLANS, PACKS } from '@/lib/billing/plans'
import { IntervalToggle, type PricingTab } from '@/app/(app)/studio/_components/billing/IntervalToggle'
import { toast } from 'sonner'
import { trackMeta, identifyUser } from '@/lib/meta-pixel'
import type { PlanInterval, PlanName } from '@/lib/billing/types'
import { FAQ_ITEMS_WITH_TRIAL } from '@/lib/billing/faq'

const TRIAL_PACK = PACKS.find(p => p.trial)!

const CTA_LABELS: Record<PlanName, string> = {
  starter: 'Start creating',
  growth: 'Start with Growth',
  scale: 'Start with Scale',
}

export default function ActivatePage() {
  const { workspaceId } = useWorkspace()
  const { user, signOut } = useAuth()
  const router = useRouter()
  const { state, isLoading } = useBillingState(workspaceId)
  const [tab, setTab] = useState<PricingTab>('yearly')
  const [checkoutLoading, setCheckoutLoading] = useState(false)
  const [openFaq, setOpenFaq] = useState<number | null>(null)
  const [profileOpen, setProfileOpen] = useState(false)
  const [avatarError, setAvatarError] = useState(false)
  const profileRef = useRef<HTMLDivElement>(null)

  // Close profile dropdown on outside click
  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setProfileOpen(false)
    }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [])

  // Redirect away only if the user has a subscription — trial users (free or paid)
  // come here to upgrade.
  const shouldRedirect = !isLoading && state &&
    (state.type === 'active' || state.type === 'past_due' || state.type === 'canceled')
  useEffect(() => {
    if (shouldRedirect) router.replace(`/workspace/${workspaceId}/home`)
  }, [shouldRedirect, router, workspaceId])
  if (shouldRedirect) return null

  // The $5 trial can only be bought once — hide it once the paid trial exists
  const trialUsed = !!state &&
    (state.type === 'trial_active' || state.type === 'trial_locked') &&
    state.trial.kind === 'paid'

  // Trial is the default tab; falls back to yearly when the trial is used up
  const effectiveTab: PricingTab = trialUsed && tab === 'trial' ? 'yearly' : tab
  const interval: PlanInterval = effectiveTab === 'trial' ? 'yearly' : effectiveTab

  async function handleCheckout(productId: string) {
    // ── Meta Pixel: fire InitiateCheckout, sharing one event_id with the CAPI event ──
    // Re-init the pixel with the user's email here so the browser event carries `em` for
    // Advanced Matching — the mount-time identify can miss if `user` wasn't hydrated yet.
    if (user?.email) identifyUser(user.email, user.id)
    const trial = PACKS.find(p => p.productId === productId)
    const plan = !trial ? PLANS.find(p => p[interval].productId === productId) : null
    const meta = trial
      ? { content_name: 'trial', value: trial.price, currency: 'USD' }
      : plan
        ? { content_name: `${plan.name}_${interval}`, value: plan[interval].price, currency: 'USD' }
        : { content_name: productId }
    const eventId = crypto.randomUUID()
    trackMeta('InitiateCheckout', meta, eventId)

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

  if (isLoading) return null

  return (
    <div className="activate">
      {/* Logo header */}
      <div className="activate__header">
        <Link href={`/workspace/${workspaceId}/home`} className="activate__logo">V<span style={{ color: 'var(--accent)' }}>y</span>nlo</Link>
        <div className="activate__profile" ref={profileRef}>
          <button
            type="button"
            className="activate__profile-trigger"
            onClick={() => setProfileOpen(p => !p)}
          >
            {user?.user_metadata?.avatar_url && !avatarError ? (
              <img src={user.user_metadata.avatar_url} alt="" className="activate__profile-avatar" onError={() => setAvatarError(true)} />
            ) : (user?.user_metadata?.full_name ?? user?.email) ? (
              <span className="activate__profile-initials">
                {(user?.user_metadata?.full_name ?? user?.email ?? '').slice(0, 2).toUpperCase()}
              </span>
            ) : (
              <span className="material-symbols-outlined" style={{ fontSize: 18 }}>person</span>
            )}
          </button>
          {profileOpen && (
            <div className="activate__profile-dropdown">
              <div className="activate__profile-email">{user?.email}</div>
              <button type="button" className="activate__profile-signout" onClick={signOut}>
                <span className="material-symbols-outlined" style={{ fontSize: 16 }}>logout</span>
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="activate__content">
        {/* ── Section 1: Plans ── */}
        <h1 className="activate__heading">Choose how to start</h1>
        <p className="activate__sub">
          {trialUsed
            ? 'Pick a plan to keep creating.'
            : 'Try Vynlo for $5, or pick a plan to start creating.'}
        </p>

        <p className="activate__social-proof">Trusted by 500+ brands creating ads with AI</p>

        <div className="activate__plans">
          <IntervalToggle value={effectiveTab} onChange={setTab} showTrial={!trialUsed} />

          {effectiveTab === 'trial' ? (
            /* Focused trial card */
            <div className="activate__trial" style={{ marginTop: 0 }}>
              <h2 className="activate__trial-heading">Not ready to commit?</h2>
              <p className="activate__trial-sub">
                Keep testing — {TRIAL_PACK.credits} more credits · every model · no time limit
              </p>
              <p className="activate__trial-value">
                Videos, images and lip sync. Credits transfer to your wallet if you subscribe.
              </p>
              <button
                type="button"
                className="activate__trial-cta"
                disabled={checkoutLoading}
                onClick={() => handleCheckout(TRIAL_PACK.productId)}
              >
                Keep testing for ${TRIAL_PACK.price}
              </button>
            </div>
          ) : (
          /* Plan cards */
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
                      <button
                        type="button"
                        className="activate__plan-rescue"
                        onClick={() => setTab('yearly')}
                      >
                        <span className="material-symbols-outlined">bolt</span>
                        Keep ${plan.yearly.savings}/yr — go annual
                      </button>
                    </div>
                  )}

                  <span className="activate__plan-credits">
                    {tier.credits.toLocaleString()} credits/{interval === 'monthly' ? 'mo' : 'yr'} · ~{feat.videosPerMonth * (interval === 'yearly' ? 12 : 1)} videos · ~{feat.imagesPerMonth * (interval === 'yearly' ? 12 : 1)} images
                  </span>

                  <div className="activate__plan-features">
                    <div className="activate__plan-feature">
                      <span className="material-symbols-outlined activate__plan-check">check</span>
                      <span>{feat.seats === '1' ? `${feat.seats} team seat` : `${feat.seats} team seats`}{feat.seats !== '1' && <> <span className="activate__plan-soon">coming soon</span></>}</span>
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
          )}
        </div>

        {/* ── Section 2: FAQ ── */}
        <div className="activate__faq">
          <h2 className="activate__faq-heading">Frequently asked questions</h2>
          {FAQ_ITEMS_WITH_TRIAL.map((item, i) => (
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

        {/* ── Section 3: Live support ── */}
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
