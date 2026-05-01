'use client'

import { PLANS } from '@/lib/billing/plans'
import type { PlanInterval, PlanName } from '@/lib/billing/types'

const PLAN_RANK: Record<PlanName, number> = { starter: 0, creator: 1, brand: 2, agency: 3 }

interface PlanGridProps {
  interval: PlanInterval
  currentPlan?: PlanName
  onSelect: (productId: string) => void
  loading?: boolean
}

function getCtaLabel(planName: PlanName, currentPlan?: PlanName): string {
  if (!currentPlan) return 'Get started'
  if (planName === currentPlan) return 'Current plan'
  return PLAN_RANK[planName] > PLAN_RANK[currentPlan]
    ? `Upgrade to ${planName}`
    : `Downgrade to ${planName}`
}

export function PlanGrid({ interval, currentPlan, onSelect, loading }: PlanGridProps) {
  return (
    <div className="plan-grid">
      {PLANS.map(plan => {
        const tier = plan[interval]
        const isCurrent = currentPlan === plan.name
        const label = getCtaLabel(plan.name, currentPlan)
        const isDowngrade = currentPlan && PLAN_RANK[plan.name] < PLAN_RANK[currentPlan]

        return (
          <div key={plan.name} className="plan-card" data-current={isCurrent || undefined}>
            <span className="plan-card__name">{plan.name}</span>

            <div className="plan-card__price">
              <span className="plan-card__amount">${tier.price}</span>
              <span className="plan-card__period">/{interval === 'monthly' ? 'mo' : 'yr'}</span>
            </div>

            <div className="plan-card__credits">
              {tier.credits.toLocaleString()} credits
              {interval === 'monthly' ? '/month' : '/year'}
            </div>

            {interval === 'yearly' && 'savings' in tier ? (
              <div className="plan-card__savings">Save ${tier.savings}/yr</div>
            ) : null}

            <button
              type="button"
              className="plan-card__cta"
              data-downgrade={isDowngrade || undefined}
              disabled={isCurrent || loading}
              onClick={() => onSelect(tier.productId)}
            >
              {label}
            </button>
          </div>
        )
      })}
    </div>
  )
}
