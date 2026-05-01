'use client';

import { useState, useEffect, useRef } from 'react';
import type { RichPickerOption } from '@/app/(app)/studio/_lib/types';
import { Icon } from './Icon';

export type { RichPickerOption };

interface RichPickerProps {
  value: string;
  onChange: (value: string) => void;
  options: RichPickerOption[];
  autoOption?: {
    label: string;
    description: string;
    creditRange: string;
    badge?: string;
  };
}

export function RichPicker({ value, onChange, options, autoOption }: RichPickerProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  const handleToggle = () => {
    const willOpen = !open;
    setOpen(willOpen);
    if (willOpen && ref.current) {
      requestAnimationFrame(() => {
        const panel = ref.current?.querySelector('.rich-picker__panel');
        if (panel) {
          (panel as HTMLElement).scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }
      });
    }
  };

  const isAuto = value === 'auto';
  const selected = isAuto ? null : options.find(o => o.id === value);

  let triggerLabel: string;
  let triggerSub: string;
  if (isAuto && autoOption) {
    triggerLabel = autoOption.label;
    triggerSub = `We pick the best model · ${autoOption.creditRange}`;
  } else if (selected) {
    triggerLabel = selected.name;
    triggerSub = `${selected.provider} · ${selected.credits}`;
  } else {
    triggerLabel = options[0]?.name ?? 'Select model';
    triggerSub = options[0] ? `${options[0].provider} · ${options[0].credits}` : '';
  }

  return (
    <div className="rich-picker" ref={ref}>
      <button
        type="button"
        className="rich-picker__trigger"
        onClick={handleToggle}
        data-open={open}
      >
        <div className="rich-picker__trigger-icon">
          <Icon name={isAuto ? 'auto_awesome' : 'model_training'} />
        </div>
        <div className="rich-picker__trigger-meta">
          <span className="rich-picker__trigger-name">{triggerLabel}</span>
          <span className="rich-picker__trigger-sub">{triggerSub}</span>
        </div>
        <Icon name="expand_more" className="rich-picker__chevron" />
      </button>

      {open && (
        <div className="rich-picker__panel">
          {/* Auto option pinned at top */}
          {autoOption && (
            <>
              <button
                type="button"
                className="rich-picker__row"
                data-active={isAuto}
                onClick={() => { onChange('auto'); setOpen(false); }}
              >
                <div className="rich-picker__row-icon">
                  <Icon name="auto_awesome" />
                </div>
                <div className="rich-picker__row-meta">
                  <div className="rich-picker__row-top">
                    <span className="rich-picker__row-name">{autoOption.label}</span>
                    {autoOption.badge && (
                      <span className="rich-picker__badge">{autoOption.badge}</span>
                    )}
                  </div>
                  <span className="rich-picker__row-sub">
                    {autoOption.description} · {autoOption.creditRange} credits
                  </span>
                </div>
                {isAuto && <Icon name="check" className="rich-picker__check" />}
              </button>
              <div className="rich-picker__section-label">Models</div>
            </>
          )}

          {/* Model options */}
          {options.map(opt => (
            <button
              key={opt.id}
              type="button"
              className="rich-picker__row"
              data-active={value === opt.id}
              onClick={() => { onChange(opt.id); setOpen(false); }}
            >
              <div className="rich-picker__row-icon">
                <Icon name="model_training" />
              </div>
              <div className="rich-picker__row-meta">
                <div className="rich-picker__row-top">
                  <span className="rich-picker__row-name">{opt.name}</span>
                  {opt.badge && (
                    <span className="rich-picker__badge">{opt.badge}</span>
                  )}
                </div>
                <span className="rich-picker__row-sub">
                  {opt.provider} · {opt.descriptor} · {opt.credits}
                </span>
              </div>
              {value === opt.id && <Icon name="check" className="rich-picker__check" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
