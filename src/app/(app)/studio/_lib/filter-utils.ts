import type { Filters, Asset, UploadItem, ProjectItem } from './types';
import { MODELS_IMAGE, MODELS_VIDEO, MODELS_LIPSYNC } from './data';

export const DATE_PRESETS = [
  { id: 'all',    label: 'All time' },
  { id: 'today',  label: 'Today' },
  { id: '7d',     label: 'Last 7 days' },
  { id: '30d',    label: 'Last 30 days' },
  { id: 'custom', label: 'Custom date' },
] as const;

export const TYPE_OPTS = [
  { id: 'all',    label: 'All' },
  { id: 'image',  label: 'Images' },
  { id: 'video',  label: 'Videos' },
] as const;

export const MODEL_OPTS = (() => {
  const seen = new Set<string>();
  const opts: { id: string; label: string }[] = [{ id: 'all', label: 'All models' }];
  for (const m of [...MODELS_IMAGE, ...MODELS_VIDEO, ...MODELS_LIPSYNC]) {
    if (!seen.has(m.id)) { seen.add(m.id); opts.push({ id: m.id, label: m.name }); }
  }
  return opts;
})();

export const DATE_LABEL: Record<string, string> = Object.fromEntries(
  DATE_PRESETS.map((d) => [d.id, d.label]),
);
export const TYPE_LABEL: Record<string, string> = { image: 'Images', video: 'Videos' };
export const MODEL_LABEL: Record<string, string> = Object.fromEntries(
  MODEL_OPTS.map((m) => [m.id, m.label]),
);

// Default filter state
export const DEFAULT_FILTERS: Filters = {
  dateId: 'all', customDateFrom: '', customDateTo: '', typeId: 'all', modelId: 'all',
};

// Human-readable date formatting: "1 Apr 2025"
export const formatShortDate = (iso: string): string => {
  const d = new Date(iso + 'T00:00:00');
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
};

// Summary label for the active date filter
export const getDateSummary = (f: Filters): string => {
  if (f.dateId === 'all') return 'Showing all time';
  if (f.dateId === 'today') return 'Showing today';
  if (f.dateId === '7d') return 'Showing last 7 days';
  if (f.dateId === '30d') return 'Showing last 30 days';
  if (f.dateId === 'custom' && f.customDateFrom && f.customDateTo) {
    return `Showing ${formatShortDate(f.customDateFrom)} \u2013 ${formatShortDate(f.customDateTo)}`;
  }
  return 'Showing all time';
};

export const isActive = (f: Filters | null): boolean =>
  !!f && (f.dateId !== 'all' || f.typeId !== 'all' || f.modelId !== 'all');

// ---- pseudo-date helpers --------------------------------------------------
export const daysAgoFromHistoryDay = (dayLabel: string, i: number): number => {
  if (dayLabel === 'Today') return 0;
  if (dayLabel === 'Yesterday') return 1;
  if (dayLabel === 'This week') return 3 + (i % 4);
  if (dayLabel === 'Earlier') return 10 + (i % 40);
  return 0;
};

export const daysAgoFromUploadWhen = (when: string): number => {
  if (/^(\d+)h ago$/i.test(when)) return 0;
  if (/yesterday/i.test(when)) return 1;
  if (/3 days/i.test(when)) return 3;
  if (/last week/i.test(when)) return 7;
  return 0;
};

export const passDate = (daysAgo: number, dateId: string, customFrom?: string, customTo?: string): boolean => {
  if (dateId === 'all') return true;
  if (dateId === 'today') return daysAgo === 0;
  if (dateId === '7d') return daysAgo <= 7;
  if (dateId === '30d') return daysAgo <= 30;
  if (dateId === 'custom' && customFrom && customTo) {
    const now = Date.now();
    const fromMs = new Date(customFrom + 'T00:00:00').getTime();
    const toMs = new Date(customTo + 'T23:59:59').getTime();
    const itemMs = now - daysAgo * 86400000;
    return itemMs >= fromMs && itemMs <= toMs;
  }
  return true;
};

// ---- Filter predicates (used by views) ------------------------------------
export const matchesHistoryItem = (
  it: Asset,
  dayLabel: string,
  i: number,
  filters: Filters,
): boolean => {
  if (filters.typeId !== 'all' && it.kind !== filters.typeId) return false;
  if (!passDate(daysAgoFromHistoryDay(dayLabel, i), filters.dateId, filters.customDateFrom, filters.customDateTo)) return false;
  if (filters.modelId !== 'all' && it.model !== filters.modelId) return false;
  return true;
};

export const matchesUpload = (u: UploadItem, filters: Filters): boolean => {
  if (filters.typeId === 'video') return false;
  if (!passDate(daysAgoFromUploadWhen(u.when), filters.dateId, filters.customDateFrom, filters.customDateTo)) return false;
  return true;
};

export const matchesProject = (p: ProjectItem, filters: Filters): boolean => {
  if (filters.typeId !== 'all') return false;
  if (filters.dateId !== 'all') return false;
  return true;
};
