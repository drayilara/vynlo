'use client'

import { useState } from 'react'
import Link from 'next/link'
import '@/app/design-system/colors_and_type.css'
import '@/app/(onboarding)/(onboarding).css'
import '@/app/landing.css'
import Nav from '@/app/_components/landing/Nav'
import Footer from '@/app/_components/landing/Footer'
import { IntervalToggle } from '@/app/(app)/studio/_components/billing/IntervalToggle'
import { PLANS, PACKS } from '@/lib/billing/plans'
import { FAQ_ITEMS_WITH_TRIAL } from '@/lib/billing/faq'
import type { PlanInterval, PlanName } from '@/lib/billing/types'

const TRIAL_PACK = PACKS.find(p => p.trial)!

const CTA_LABELS: Record<PlanName, string> = {
  starter: 'Start creating',
  growth: 'Start with Growth',
  scale: 'Start with Scale',
}

export default function PlansPage() {
  const [interval, setInterval] = useState<PlanInterval>('yearly')
  const [openFaq, setOpenFaq] = useState<number | null>(null)

  return (
    <div className="bg-[var(--bg)] text-[var(--fg)] w-full min-h-full pt-[72px]">
      <div className="vynlo">
        <Nav />
      </div>

      <div className="activate" style={{ minHeight: 'auto' }}>
        <div className="activate__content">
          {/* ── Section 1: Plans ── */}
          <h1 className="activate__heading">Choose your plan</h1>
          <p className="activate__sub">
            Pick a plan to start creating, or try Vynlo with a small credit pack.
          </p>

          <p className="activate__social-proof">Trusted by 500+ brands creating ads with AI</p>

          <div className="activate__plans">
            <IntervalToggle value={interval} onChange={(v) => { if (v !== 'trial') setInterval(v) }} />

            {/* Plan cards */}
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
                          onClick={() => setInterval('yearly')}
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

                    <Link
                      href="/signup"
                      className="activate__plan-cta"
                      data-featured={isFeatured || undefined}
                      style={{ textAlign: 'center', textDecoration: 'none' }}
                    >
                      {CTA_LABELS[plan.name]}
                    </Link>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Divider */}
          <div className="activate__divider">or</div>

          {/* Trial card */}
          <div className="activate__trial">
            <h2 className="activate__trial-heading">Try Vynlo first</h2>
            <p className="activate__trial-sub">
              50 credits. Every model. No time limit.
            </p>
            <p className="activate__trial-value">The fastest way to see if Vynlo works for your brand</p>
            <Link
              href="/signup"
              className="activate__trial-cta"
              style={{ textDecoration: 'none' }}
            >
              Start trial for ${TRIAL_PACK.price}
            </Link>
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
            <p className="activate__support-text">Have questions? We&apos;re here to help.</p>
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

      <div className="vynlo">
        <Footer />
      </div>
    </div>
  )
}
