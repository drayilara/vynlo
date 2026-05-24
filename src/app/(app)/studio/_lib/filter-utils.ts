import type { Filters, Asset } from './types';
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

// ---- Date check (direct timestamp comparison) ----------------------------
const passDate = (isoDate: string | undefined, f: Filters): boolean => {
  if (f.dateId === 'all' || !isoDate) return true;
  const t = new Date(isoDate).getTime();
  const now = Date.now();
  if (f.dateId === 'today') return new Date(isoDate).toDateString() === new Date().toDateString();
  if (f.dateId === '7d') return now - t <= 7 * 86_400_000;
  if (f.dateId === '30d') return now - t <= 30 * 86_400_000;
  if (f.dateId === 'custom' && f.customDateFrom && f.customDateTo) {
    return t >= new Date(f.customDateFrom + 'T00:00:00').getTime()
        && t <= new Date(f.customDateTo + 'T23:59:59').getTime();
  }
  return true;
};

// Universal filter — works on any Asset with createdAt
export const matchesAsset = (a: Asset, filters: Filters): boolean => {
  if (filters.typeId !== 'all' && a.kind !== filters.typeId) return false;
  if (filters.modelId !== 'all' && a.model && a.model !== filters.modelId) return false;
  return passDate(a.createdAt, filters);
};
