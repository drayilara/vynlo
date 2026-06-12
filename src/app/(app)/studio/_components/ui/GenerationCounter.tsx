'use client';

import { Icon } from './Icon';

interface GenerationCounterProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
}

export function GenerationCounter({ value, onChange, min = 1, max = 4 }: GenerationCounterProps) {
  return (
    <div className="gen-counter">
      <button
        type="button"
        className="gen-counter__btn"
        disabled={value <= min}
        onClick={() => onChange(Math.max(min, value - 1))}
        aria-label="Fewer generations"
      >
        <Icon name="remove" />
      </button>
      <span className="gen-counter__value">{value}</span>
      <button
        type="button"
        className="gen-counter__btn"
        disabled={value >= max}
        onClick={() => onChange(Math.min(max, value + 1))}
        aria-label="More generations"
      >
        <Icon name="add" />
      </button>
    </div>
  );
}
