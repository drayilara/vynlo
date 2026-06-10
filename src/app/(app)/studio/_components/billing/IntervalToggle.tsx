'use client'

import type { PlanInterval } from '@/lib/billing/types'

export type PricingTab = PlanInterval | 'trial'

interface IntervalToggleProps {
  value: PricingTab
  onChange: (value: PricingTab) => void
  /** Adds a "$5 Trial" segment ahead of Monthly/Yearly. */
  showTrial?: boolean
  disabled?: boolean
}

export function IntervalToggle({ value, onChange, showTrial, disabled }: IntervalToggleProps) {
  return (
    <div className="activate__toggle">
      {showTrial && (
        <button
          type="button"
          className="activate__toggle-btn"
          data-active={value === 'trial' || undefined}
          disabled={disabled}
          onClick={() => onChange('trial')}
        >
          $5 Trial
        </button>
      )}
      <button
        type="button"
        className="activate__toggle-btn"
        data-active={value === 'monthly' || undefined}
        disabled={disabled}
        onClick={() => onChange('monthly')}
      >
        Monthly
      </button>
      <button
        type="button"
        className="activate__toggle-btn"
        data-active={value === 'yearly' || undefined}
        disabled={disabled}
        onClick={() => onChange('yearly')}
      >
        Yearly<span className="activate__toggle-badge">Save 20%</span>
      </button>
    </div>
  )
}
