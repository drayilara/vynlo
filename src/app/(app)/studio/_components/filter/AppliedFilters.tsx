'use client';

import React from 'react';
import { Icon } from '@/app/(app)/studio/_components/ui/Icon';
import { isActive, DATE_LABEL, TYPE_LABEL, MODEL_LABEL, DEFAULT_FILTERS, formatShortDate } from '@/app/(app)/studio/_lib/filter-utils';
import type { Filters } from '@/app/(app)/studio/_lib/types';

interface AppliedFiltersProps {
  filters: Filters;
  setFilters: React.Dispatch<React.SetStateAction<Filters>>;
}

export function AppliedFilters({ filters, setFilters }: AppliedFiltersProps) {
  if (!isActive(filters)) return null;

  const chips: { key: string; label: string; clear: () => void }[] = [];

  if (filters.dateId !== 'all') {
    const dateLabel = filters.dateId === 'custom' && filters.customDateFrom && filters.customDateTo
      ? `${formatShortDate(filters.customDateFrom)} \u2013 ${formatShortDate(filters.customDateTo)}`
      : DATE_LABEL[filters.dateId] || 'Custom range';
    chips.push({
      key: 'd', label: dateLabel, clear: () => setFilters(f => ({ ...f, dateId: 'all', customDateFrom: '', customDateTo: '' })),
    });
  }
  if (filters.typeId !== 'all') chips.push({
    key: 't', label: TYPE_LABEL[filters.typeId], clear: () => setFilters(f => ({ ...f, typeId: 'all' })),
  });
  if (filters.modelId !== 'all') chips.push({
    key: 'm', label: MODEL_LABEL[filters.modelId], clear: () => setFilters(f => ({ ...f, modelId: 'all' })),
  });
  return (
    <div className="applied-filters-wrap">
      <div className="applied-filters">
        <span className="applied-filters__label">Filters</span>
        {chips.map((c) => (
          <button key={c.key} type="button" className="applied-chip" onClick={c.clear}>
            <span>{c.label}</span>
            <Icon name="close" />
          </button>
        ))}
        <button type="button" className="applied-filters__clear" onClick={() => setFilters(DEFAULT_FILTERS)}>
          Clear all
        </button>
      </div>
      <div className="applied-filters__hint">Showing results across all media.</div>
    </div>
  );
}
