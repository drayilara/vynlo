'use client';

import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import type { ModelOption } from '@/app/(app)/studio/_lib/types';
import { useStudio } from '@/app/(app)/studio/_lib/studio-context';
import { Icon } from './Icon';

interface SelectProps {
  icon: string;
  label: string;
  options: ModelOption[];
  value: string;
  onChange: (v: string) => void;
}

export function Select({ icon, label, options, value, onChange }: SelectProps) {
  const { isMobile } = useStudio();
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.id === value) || options[0];
  const ref = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const portalRef = useRef<HTMLDivElement>(null);
  const portalStyleRef = useRef<React.CSSProperties>({});

  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        if (portalRef.current?.contains(e.target as Node)) return;
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  // Close on scroll (mobile portal detaches from trigger)
  useEffect(() => {
    if (!open || !isMobile) return;
    const scroller = triggerRef.current?.closest('.tool__body') ?? window;
    const h = () => setOpen(false);
    scroller.addEventListener('scroll', h, { passive: true });
    return () => scroller.removeEventListener('scroll', h);
  }, [open, isMobile]);

  const handleToggle = () => {
    const willOpen = !open;
    setOpen(willOpen);
    if (willOpen && isMobile && triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      portalStyleRef.current = {
        position: 'fixed',
        top: rect.bottom + 4,
        left: 16,
        right: 16,
        maxHeight: `calc(100vh - ${rect.bottom + 4 + 120}px)`,
        zIndex: 500,
      };
    }
  };

  const panelContent = (
    <>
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
            <span className="popover__item-name">{o.name}</span>
            {o.sub && (
              <span className="popover__item-sub">{o.sub}</span>
            )}
          </div>
        </button>
      ))}
    </>
  );

  return (
    <div style={{ position: 'relative' }} ref={ref}>
      <button ref={triggerRef} className="select" type="button" onClick={handleToggle}>
        <Icon name={icon} className="select__ico" />
        <div className="select__meta">
          <span className="top">{label}</span>
          <span className="val">{current.name}</span>
        </div>
        <Icon name="expand_more" className="select__ico" />
      </button>

      {open && !isMobile && (
        <div
          className="popover"
          style={{ top: 'calc(100% + 4px)', left: 0, right: 0, minWidth: 0 }}
        >
          {panelContent}
        </div>
      )}

      {open && isMobile && createPortal(
        <div ref={portalRef} className="select__portal" style={portalStyleRef.current}>
          <div className="popover popover--portal">
            {panelContent}
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}
