'use client';

import React from 'react';
import { Icon } from '@/app/(app)/studio/_components/ui/Icon';
import { DATE_PRESETS, TYPE_OPTS, MODEL_OPTS, isActive, DEFAULT_FILTERS, getDateSummary } from '@/app/(app)/studio/_lib/filter-utils';
import type { Filters } from '@/app/(app)/studio/_lib/types';

/* ---- DateRangePicker (inline calendar) ---- */

function toISO(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function fmtShort(iso: string): string {
  const d = new Date(iso + 'T00:00:00');
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

function getStartDow(year: number, month: number): number {
  return new Date(year, month, 1).getDay();
}

interface DateRangePickerProps {
  from: string;
  to: string;
  onApply: (from: string, to: string) => void;
  onClear: () => void;
}

function DateRangePicker({ from, to, onApply, onClear }: DateRangePickerProps) {
  const today = new Date();
  const initDate = from ? new Date(from + 'T00:00:00') : today;
  const [viewYear, setViewYear] = React.useState(initDate.getFullYear());
  const [viewMonth, setViewMonth] = React.useState(initDate.getMonth());
  const [selStart, setSelStart] = React.useState(from);
  const [selEnd, setSelEnd] = React.useState(to);
  const [calOpen, setCalOpen] = React.useState(false);

  const monthLabel = new Date(viewYear, viewMonth).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const daysInMonth = getDaysInMonth(viewYear, viewMonth);
  const startDow = getStartDow(viewYear, viewMonth);

  // Previous month's trailing days
  const prevDays = getDaysInMonth(viewYear, viewMonth - 1);
  const trailingDays = Array.from({ length: startDow }, (_, i) => ({
    day: prevDays - startDow + 1 + i,
    iso: toISO(new Date(viewYear, viewMonth - 1, prevDays - startDow + 1 + i)),
    outside: true,
  }));
  // Current month's days
  const currentDays = Array.from({ length: daysInMonth }, (_, i) => ({
    day: i + 1,
    iso: toISO(new Date(viewYear, viewMonth, i + 1)),
    outside: false,
  }));
  // Next month's leading days to fill grid
  const totalCells = trailingDays.length + currentDays.length;
  const remaining = totalCells % 7 === 0 ? 0 : 7 - (totalCells % 7);
  const leadingDays = Array.from({ length: remaining }, (_, i) => ({
    day: i + 1,
    iso: toISO(new Date(viewYear, viewMonth + 1, i + 1)),
    outside: true,
  }));
  const allDays = [...trailingDays, ...currentDays, ...leadingDays];

  const handleDayClick = (iso: string) => {
    if (!selStart || (selStart && selEnd)) {
      // Start new selection
      setSelStart(iso);
      setSelEnd('');
    } else {
      // Complete the range
      if (iso < selStart) {
        setSelEnd(selStart);
        setSelStart(iso);
      } else {
        setSelEnd(iso);
      }
    }
  };

  const isInRange = (iso: string) => {
    if (!selStart) return false;
    if (!selEnd) return iso === selStart;
    return iso >= selStart && iso <= selEnd;
  };
  const isEndpoint = (iso: string) => iso === selStart || iso === selEnd;
  const isRangeStart = (iso: string) => iso === selStart && !!selEnd;
  const isRangeEnd = (iso: string) => iso === selEnd;

  const prevMonth = () => {
    if (viewMonth === 0) { setViewMonth(11); setViewYear(y => y - 1); }
    else setViewMonth(m => m - 1);
  };
  const nextMonth = () => {
    if (viewMonth === 11) { setViewMonth(0); setViewYear(y => y + 1); }
    else setViewMonth(m => m + 1);
  };

  const isRange = selStart && selEnd && selStart !== selEnd;

  return (
    <div className="cal-range">
      <button type="button" className="cal-range__trigger" onClick={() => setCalOpen(v => !v)}>
        <span className="cal-range__trigger-label">
          {selStart
            ? isRange
              ? <>{fmtShort(selStart)} <Icon name="arrow_forward" /> {fmtShort(selEnd)}</>
              : fmtShort(selStart)
            : 'Select dates'}
        </span>
        <Icon name={calOpen ? 'expand_less' : 'expand_more'} />
      </button>
      {calOpen && (
        <div className="cal-range__dropdown">
          <div className="cal-range__nav">
            <button type="button" onClick={prevMonth} aria-label="Previous month"><Icon name="chevron_left" /></button>
            <span className="cal-range__month">{monthLabel}</span>
            <button type="button" onClick={nextMonth} aria-label="Next month"><Icon name="chevron_right" /></button>
          </div>
          <div className="cal-range__dow">
            {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(d => <span key={d}>{d}</span>)}
          </div>
          <div className="cal-range__grid">
            {allDays.map((cell) => (
              <button
                key={cell.iso + (cell.outside ? '-out' : '')}
                type="button"
                className="cal-range__day"
                data-outside={cell.outside || undefined}
                data-in-range={isInRange(cell.iso) || undefined}
                data-endpoint={isEndpoint(cell.iso) || undefined}
                data-range-start={isRangeStart(cell.iso) || undefined}
                data-range-end={isRangeEnd(cell.iso) || undefined}
                data-today={cell.iso === toISO(today) || undefined}
                onClick={() => handleDayClick(cell.iso)}
              >{cell.day}</button>
            ))}
          </div>
          <div className="cal-range__footer">
            <button type="button" className="cal-range__clear" onClick={() => { setSelStart(''); setSelEnd(''); onClear(); }}>Clear</button>
            <button type="button" className="cal-range__cancel" onClick={() => { setSelStart(from); setSelEnd(to); setCalOpen(false); }}>Cancel</button>
            <button
              type="button"
              className="cal-range__apply"
              disabled={!selStart}
              onClick={() => { onApply(selStart, selEnd || selStart); setCalOpen(false); }}
            >Apply</button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---- ModelDropdown (custom searchable dropdown) ---- */

const sortedModelOpts = [...MODEL_OPTS].sort((a, b) => {
  if (a.id === 'all') return -1;
  if (b.id === 'all') return 1;
  return a.label.localeCompare(b.label);
});

interface ModelDropdownProps {
  value: string;
  onChange: (id: string) => void;
}

function ModelDropdown({ value, onChange }: ModelDropdownProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  const searchRef = React.useRef<HTMLInputElement>(null);
  const [open, setOpen] = React.useState(false);
  const [search, setSearch] = React.useState('');

  const activeLabel = MODEL_OPTS.find(m => m.id === value)?.label ?? 'All models';

  const filtered = sortedModelOpts.filter(m =>
    m.id === 'all' || m.label.toLowerCase().includes(search.toLowerCase())
  );

  React.useEffect(() => {
    if (open) searchRef.current?.focus();
  }, [open]);

  React.useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [open]);

  return (
    <div className="model-dd" ref={ref}>
      <button type="button" className="model-dd__trigger" onClick={() => { setOpen(v => !v); setSearch(''); }}>
        <span>{activeLabel}</span>
        <Icon name={open ? 'expand_less' : 'expand_more'} />
      </button>
      {open && (
        <div className="model-dd__dropdown">
          <div className="model-dd__search">
            <Icon name="search" />
            <input
              ref={searchRef}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search models"
            />
          </div>
          <div className="model-dd__list">
            {filtered.length === 0 && (
              <div className="model-dd__empty">No models found</div>
            )}
            {filtered.map((m) => (
              <button
                key={m.id}
                type="button"
                className="model-dd__item"
                data-active={value === m.id || undefined}
                onClick={() => { onChange(m.id); setOpen(false); }}
              >
                <span>{m.label}</span>
                {value === m.id && <Icon name="check" />}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ---- FilterPopover ---- */

interface FilterPopoverProps {
  anchorRef: React.RefObject<HTMLButtonElement | null>;
  filters: Filters;
  setFilters: React.Dispatch<React.SetStateAction<Filters>>;
  onClose: () => void;
}

export function FilterPopover({ anchorRef, filters, setFilters, onClose }: FilterPopoverProps) {
  const popRef = React.useRef<HTMLDivElement>(null);
  const [pos, setPos] = React.useState({ top: 0, right: 0 });

  React.useLayoutEffect(() => {
    if (!anchorRef?.current) return;
    const r = anchorRef.current.getBoundingClientRect();
    setPos({ top: r.bottom + 8, right: Math.max(12, window.innerWidth - r.right) });
  }, [anchorRef]);

  React.useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (popRef.current && popRef.current.contains(e.target as Node)) return;
      if (anchorRef.current && anchorRef.current.contains(e.target as Node)) return;
      onClose();
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [anchorRef, onClose]);

  const update = (patch: Partial<Filters>) => setFilters(prev => ({ ...prev, ...patch }));
  const showCustomPanel = filters.dateId === 'custom';

  return (
    <div
      className="filter-pop"
      ref={popRef}
      role="dialog"
      aria-label="Filters"
      style={{ position: 'fixed', top: pos.top, right: pos.right }}
    >
      <div className="filter-pop__arrow" />
      <div className="filter-pop__head">
        <span className="filter-pop__title">Filters</span>
        {isActive(filters) && (
          <button type="button" className="filter-pop__clear" onClick={() => setFilters(DEFAULT_FILTERS)}>
            Clear all
          </button>
        )}
      </div>

      <div className="filter-pop__section">
        <div className="filter-pop__label">Date</div>
        <div className="filter-pop__chips">
          {DATE_PRESETS.map((d) => (
            <button
              key={d.id}
              type="button"
              className="filter-chip"
              data-active={filters.dateId === d.id}
              onClick={() => {
                if (d.id === 'custom') {
                  update({ dateId: 'custom' });
                } else {
                  update({ dateId: d.id, customDateFrom: '', customDateTo: '' });
                }
              }}
            >{d.label}</button>
          ))}
        </div>
        {showCustomPanel && (
          <DateRangePicker
            from={filters.customDateFrom}
            to={filters.customDateTo}
            onApply={(from, to) => update({ dateId: 'custom', customDateFrom: from, customDateTo: to })}
            onClear={() => update({ dateId: 'all', customDateFrom: '', customDateTo: '' })}
          />
        )}
        <div className="filter-pop__date-summary">{getDateSummary(filters)}</div>
      </div>

      <div className="filter-pop__section">
        <div className="filter-pop__label">Type</div>
        <div className="filter-pop__chips">
          {TYPE_OPTS.map((t) => (
            <button
              key={t.id}
              type="button"
              className="filter-chip"
              data-active={filters.typeId === t.id}
              onClick={() => update({ typeId: t.id })}
            >{t.label}</button>
          ))}
        </div>
      </div>

      <div className="filter-pop__section">
        <div className="filter-pop__label">Model</div>
        <ModelDropdown
          value={filters.modelId}
          onChange={(id) => update({ modelId: id })}
        />
      </div>

    </div>
  );
}
