'use client';

import { useState, useEffect, useRef } from 'react';
import type { ModelOption } from '@/app/(app)/studio/_lib/types';
import { Icon } from './Icon';

interface SelectProps {
  icon: string;
  label: string;
  options: ModelOption[];
  value: string;
  onChange: (v: string) => void;
}

export function Select({ icon, label, options, value, onChange }: SelectProps) {
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.id === value) || options[0];
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  return (
    <div style={{ position: 'relative' }} ref={ref}>
      <button className="select" type="button" onClick={() => setOpen((v) => !v)}>
        <Icon name={icon} className="select__ico" />
        <div className="select__meta">
          <span className="top">{label}</span>
          <span className="val">{current.name}</span>
        </div>
        <Icon name="expand_more" className="select__ico" />
      </button>
      {open && (
        <div
          className="popover"
          style={{ top: 'calc(100% + 4px)', left: 0, right: 0, minWidth: 0 }}
        >
          {options.map((o) => (
            <button
              key={o.id}
              className="popover__item"
              onClick={() => {
                onChange(o.id);
                setOpen(false);
              }}
            >
              <Icon name={o.id === value ? 'check' : 'radio_button_unchecked'} />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <span style={{ fontSize: 13, fontWeight: 600 }}>{o.name}</span>
                {o.sub && (
                  <span style={{ fontSize: 11, color: 'var(--muted)' }}>{o.sub}</span>
                )}
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
