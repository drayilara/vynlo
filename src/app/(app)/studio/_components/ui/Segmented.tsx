'use client';

import type { OptionItem } from '@/app/(app)/studio/_lib/types';

interface SegmentedProps {
  options: OptionItem[];
  value: string;
  onChange: (v: string) => void;
  cols?: number;
  disabled?: boolean;
}

export function Segmented({ options, value, onChange, cols, disabled }: SegmentedProps) {
  return (
    <div className="segmented" data-cols={cols || options.length} data-disabled={disabled || undefined}>
      {options.map((o) => (
        <button
          key={o.id}
          data-active={value === o.id}
          onClick={() => !disabled && onChange(o.id)}
          type="button"
        >
          {o.w ? (
            <div
              className="ratio-box"
              style={{ width: o.w + 'px', height: o.h + 'px' }}
            />
          ) : null}
          <span>{o.label || o.id}</span>
          {o.sub ? <span className="sub">{o.sub}</span> : null}
        </button>
      ))}
    </div>
  );
}
