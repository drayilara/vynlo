'use client';

import { useState, useEffect, useRef } from 'react';
import { Icon } from './Icon';

/* Ratio / quality → context label mapping */
const RATIO_CONTEXT: Record<string, string> = {
  'auto': 'Best fit',
  '1:1': 'Square · Instagram',
  '1:4': 'Ultra tall',
  '1:8': 'Banner tall',
  '2:3': 'Portrait · Print',
  '3:2': 'Landscape · Print',
  '3:4': 'Portrait · Threads',
  '4:1': 'Ultra wide banner',
  '4:3': 'Landscape · Classic',
  '4:5': 'Portrait · Instagram',
  '5:4': 'Landscape · Photo',
  '8:1': 'Panoramic banner',
  '9:16': 'Story · TikTok · Reels',
  '16:9': 'Landscape · YouTube',
  '21:9': 'Cinematic · Ultra wide',
  'standard': 'TikTok · Reels · Shorts',
  'hd': 'YouTube · Meta Ads',
  'cinema': '4K · TV · High-end production',
  '480p': 'Fast generation',
  '720p': 'TikTok · Reels · Shorts',
  '1080p': 'YouTube · Meta Ads',
  '4k': 'Cinema',
};

/* Ratios shown in the "Most used" group (in display order) */
const MOST_USED_RATIOS = new Set(['9:16', '1:1', '16:9']);

/* Compute visual ratio box dimensions */
function ratioToBox(ratio: string, maxDim = 18): { w: number; h: number } | null {
  if (ratio === 'auto') return null;
  const parts = ratio.split(':');
  if (parts.length !== 2) return null;
  const rw = parseInt(parts[0], 10);
  const rh = parseInt(parts[1], 10);
  if (!rw || !rh) return null;
  const scale = maxDim / Math.max(rw, rh);
  return { w: Math.round(rw * scale), h: Math.round(rh * scale) };
}

interface RatioDropdownProps {
  options: { value: string; label: string }[];
  value: string;
  onChange: (v: string) => void;
  icon?: string | false;
  /** When true, splits options into "Most used" and collapsible "Others" */
  grouped?: boolean;
}

export function RatioDropdown({ options, value, onChange, icon, grouped }: RatioDropdownProps) {
  const [open, setOpen] = useState(false);
  const [showOthers, setShowOthers] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const current = options.find(o => o.value === value);
  const context = RATIO_CONTEXT[value] ?? '';
  const box = ratioToBox(value);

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
    if (!willOpen) setShowOthers(false);
    if (willOpen && ref.current) {
      requestAnimationFrame(() => {
        const panel = ref.current?.querySelector('.ratio-dropdown__panel');
        if (panel) {
          (panel as HTMLElement).scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }
      });
    }
  };

  // Split into groups when enabled and enough options exist
  const useGrouping = grouped && options.length > 3;
  const mostUsed = useGrouping
    ? ['9:16', '1:1', '16:9']
        .map(v => options.find(o => o.value === v))
        .filter((o): o is { value: string; label: string } => o != null)
    : [];
  const others = useGrouping
    ? options.filter(o => !MOST_USED_RATIOS.has(o.value))
    : [];
  // If selected value is in "Others", auto-expand so it's visible
  const selectedInOthers = useGrouping && others.some(o => o.value === value);

  const renderItem = (opt: { value: string; label: string }) => {
    const optBox = ratioToBox(opt.value);
    const optCtx = RATIO_CONTEXT[opt.value] ?? '';
    const active = value === opt.value;
    return (
      <button
        key={opt.value}
        type="button"
        className="ratio-dropdown__item"
        data-active={active}
        onClick={() => { onChange(opt.value); setOpen(false); setShowOthers(false); }}
      >
        {(optBox || (icon !== false && icon)) && (
          <span className="ratio-dropdown__item-preview">
            {optBox ? (
              <span className="ratio-dropdown__box" style={{ width: optBox.w, height: optBox.h }} />
            ) : (
              <Icon name={icon as string} />
            )}
          </span>
        )}
        <span className="ratio-dropdown__item-label">{opt.label}</span>
        {optCtx && <span className="ratio-dropdown__item-ctx">{optCtx}</span>}
        {active && <Icon name="check" className="ratio-dropdown__check" />}
      </button>
    );
  };

  return (
    <div className="ratio-dropdown" ref={ref}>
      <button
        type="button"
        className="ratio-dropdown__trigger"
        onClick={handleToggle}
      >
        {(box || (icon !== false && icon)) && (
          <span className="ratio-dropdown__preview">
            {box ? (
              <span className="ratio-dropdown__box" style={{ width: box.w, height: box.h }} />
            ) : (
              <Icon name={icon as string} />
            )}
          </span>
        )}
        <span className="ratio-dropdown__trigger-meta">
          <span className="ratio-dropdown__trigger-val">{current?.label ?? value}</span>
          {context && <span className="ratio-dropdown__trigger-ctx">{context}</span>}
        </span>
        <Icon name="expand_more" className="ratio-dropdown__chevron" />
      </button>

      {open && (
        <div className="ratio-dropdown__panel">
          {useGrouping ? (
            <>
              <div className="ratio-dropdown__group-label">Most used</div>
              {mostUsed.map(renderItem)}
              {others.length > 0 && (
                <>
                  <button
                    type="button"
                    className="ratio-dropdown__others-toggle"
                    onClick={() => {
                      const willShow = !showOthers;
                      setShowOthers(willShow);
                      if (willShow && ref.current) {
                        requestAnimationFrame(() => {
                          const panel = ref.current?.querySelector('.ratio-dropdown__panel');
                          if (panel) {
                            (panel as HTMLElement).scrollIntoView({ block: 'nearest', behavior: 'smooth' });
                          }
                        });
                      }
                    }}
                  >
                    <span>Others</span>
                    <Icon name={showOthers || selectedInOthers ? 'expand_less' : 'expand_more'} />
                  </button>
                  {(showOthers || selectedInOthers) && others.map(renderItem)}
                </>
              )}
            </>
          ) : (
            options.map(renderItem)
          )}
        </div>
      )}
    </div>
  );
}
