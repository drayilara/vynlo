'use client'

import type { PlanInterval } from '@/lib/billing/types'

interface IntervalToggleProps {
  value: PlanInterval
  onChange: (interval: PlanInterval) => void
  disabled?: boolean
}

export function IntervalToggle({ value, onChange, disabled }: IntervalToggleProps) {
  return (
    <div className="activate__toggle">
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
