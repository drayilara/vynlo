'use client'

import { useRef, useCallback } from 'react'
import { motion } from 'framer-motion'

interface DiscreteSliderProps {
  labels: string[]
  value: number
  onChange: (index: number) => void
  disabled?: boolean
}

const SPRING = { type: 'spring' as const, stiffness: 400, damping: 32 }

export function DiscreteSlider({ labels, value, onChange, disabled }: DiscreteSliderProps) {
  const trackRef = useRef<HTMLDivElement>(null)
  const count = labels.length
  const maxIndex = count - 1

  const snapToNearest = useCallback(
    (clientX: number) => {
      const track = trackRef.current
      if (!track || disabled) return
      const rect = track.getBoundingClientRect()
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width))
      const nearest = Math.round(ratio * maxIndex)
      onChange(nearest)
    },
    [maxIndex, onChange, disabled],
  )

  function handleTrackClick(e: React.MouseEvent) {
    snapToNearest(e.clientX)
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (disabled) return
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault()
      onChange(Math.min(value + 1, maxIndex))
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault()
      onChange(Math.max(value - 1, 0))
    }
  }

  // Fill width as percentage of the track (dot-to-dot, not edge-to-edge)
  const fillPct = maxIndex > 0 ? (value / maxIndex) * 100 : 0

  return (
    <div
      className="dslider"
      data-disabled={disabled || undefined}
      role="slider"
      tabIndex={disabled ? -1 : 0}
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={maxIndex}
      aria-label="Pack selector"
      onKeyDown={handleKeyDown}
    >
      {/* Labels */}
      <div className="dslider__labels">
        {labels.map((label, i) => (
          <button
            key={label}
            type="button"
            className="dslider__label"
            data-active={i === value || undefined}
            disabled={disabled}
            aria-label={`Select ${label}`}
            onClick={() => onChange(i)}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Track — inset to align with label centers */}
      <div className="dslider__track-area" onClick={handleTrackClick}>
        <div ref={trackRef} className="dslider__track">
          {/* Fill bar */}
          <motion.div
            className="dslider__fill"
            animate={{ width: `${fillPct}%` }}
            transition={SPRING}
          />

          {/* Dots at each stop */}
          {labels.map((_, i) => {
            const dotPct = maxIndex > 0 ? (i / maxIndex) * 100 : 0
            return (
              <span
                key={i}
                className="dslider__dot"
                data-reached={i <= value || undefined}
                data-active={i === value || undefined}
                style={{ left: `${dotPct}%` }}
              />
            )
          })}
        </div>
      </div>
    </div>
  )
}
