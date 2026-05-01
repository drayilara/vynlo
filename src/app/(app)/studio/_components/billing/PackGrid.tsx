'use client'

import { PACKS, findSmallestCoveringPack } from '@/lib/billing/plans'

interface PackGridProps {
  selectedId: string | null
  onSelect: (productId: string) => void
  /** When provided, auto-selects the smallest covering pack. */
  shortfall?: number
  /** Hide the trial pack (e.g. inside BuyCreditsModal where user already has a sub). */
  hideTrial?: boolean
  loading?: boolean
}

export function PackGrid({ selectedId, onSelect, shortfall, hideTrial, loading }: PackGridProps) {
  const packs = hideTrial ? PACKS.filter(p => !p.trial) : PACKS

  // Auto-select on first render if shortfall provided and nothing selected yet
  const autoSelected = shortfall ? findSmallestCoveringPack(shortfall)?.productId : undefined
  const activeId = selectedId ?? autoSelected ?? null

  return (
    <div className="pack-grid">
      {packs.map(pack => {
        const isSelected = activeId === pack.productId
        const rate = (pack.price / pack.credits * 100).toFixed(0)

        return (
          <button
            key={pack.productId}
            type="button"
            className="pack-card"
            data-selected={isSelected || undefined}
            data-trial={pack.trial || undefined}
            disabled={loading}
            onClick={() => onSelect(pack.productId)}
          >
            <span className="pack-card__name">{pack.name}</span>
            <span className="pack-card__credits">{pack.credits.toLocaleString()} credits</span>
            <span className="pack-card__price">${pack.price}</span>
            <span className="pack-card__rate">{rate}&#162;/credit</span>
          </button>
        )
      })}
    </div>
  )
}
