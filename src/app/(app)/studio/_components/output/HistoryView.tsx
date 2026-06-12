'use client';

import React from 'react';
import Skeleton from 'react-loading-skeleton';
import 'react-loading-skeleton/dist/skeleton.css';
import { AnimatePresence } from 'framer-motion';
import { Icon } from '@/app/(app)/studio/_components/ui/Icon';
import { Empty } from '@/app/(app)/studio/_components/output/Empty';
import { HistoryItem, ConfirmDeleteModal } from '@/app/(app)/studio/_components/output/HistoryItem';
import { SelectionBar } from '@/app/(app)/studio/_components/output/SelectionBar';
import { downloadAsset } from '@/app/(app)/studio/_lib/asset-utils';
import { isActive, matchesAsset } from '@/app/(app)/studio/_lib/filter-utils';
import type { JobRow } from '@/lib/job-engine/types';
import type { Asset, Filters, HistoryGroup } from '@/app/(app)/studio/_lib/types';

// ── Per-job card — renders skeleton, error, or result based on job status ──

interface JobCardProps {
  job: JobRow;
  onDismiss?: (jobId: string) => void;
  onOpen: (item: Asset) => void;
  onUseAssetIn?: (asset: Asset, toolId: string) => void;
  onDeleteAsset?: (asset: Asset) => void;
  onSaveAsActor?: (asset: Asset) => void;
  onSaveAsSystemActor?: (asset: Asset) => void;
  isAdmin?: boolean;
  selected: boolean;
  idx: number;
  onToggle: (item: Asset, idx: number, e: React.MouseEvent) => void;
  selectMode: boolean;
}

function JobCard({ job, idx, onDismiss, onOpen, onUseAssetIn, onDeleteAsset, onSaveAsActor, onSaveAsSystemActor, isAdmin, selected, onToggle, selectMode }: JobCardProps) {
  if (job.status === 'queued' || job.status === 'running') {
    return (
      <div className="history__item" style={{ overflow: 'hidden', lineHeight: 1 }}>
        <Skeleton
          height="100%"
          width="100%"
          baseColor="#1A1A1A"
          highlightColor="#2C2C2C"
          borderRadius={0}
        />
      </div>
    );
  }
  if (job.status === 'failed') {
    return (
      <div className="history__item history__item--failed">
        <div className="history__failed-icon">
          <Icon name="error" />
        </div>
        <p className="history__failed-text">Generation failed</p>
        <div className="history__failed-actions">
          <button
            type="button"
            className="history__failed-link"
            onClick={() => {
              const msg = `I encountered an error with a generation, please help me.\nHere is the context: ${JSON.stringify(job, null, 2)}`;
              window.$crisp?.push(['do', 'chat:open']);
              window.$crisp?.push(['do', 'message:send', ['text', msg]]);
            }}
          >Contact support</button>
          <button type="button" className="history__failed-dismiss" onClick={() => onDismiss?.(job.id)}>Dismiss</button>
        </div>
      </div>
    );
  }
  if (job.status === 'succeeded' && job.result_urls?.length > 0) {
    const kind = (job.result_type as 'image' | 'video') || 'image';
    const item: Asset = {
      id: job.id,
      src: job.result_urls[0],
      coverSrc: job.cover_urls?.[0] || undefined,
      kind,
      model: job.model_id,
      prompt: job.prompt,
      origin: 'history',
      createdAt: job.created_at,
      _id: job.id,
    };
    return (
      <HistoryItem
        item={item}
        idx={idx}
        onOpen={onOpen}
        onUseAssetIn={onUseAssetIn}
        onDeleteAsset={onDeleteAsset}
        onSaveAsActor={onSaveAsActor}
        onSaveAsSystemActor={onSaveAsSystemActor}
        isAdmin={isAdmin}
        selected={selected}
        onToggle={onToggle}
        selectMode={selectMode}
      />
    );
  }
  return null;
}

// ── HistoryView ──

interface HistoryViewProps {
  media: string;
  activeJobs: JobRow[];
  failedHistoryJobs?: JobRow[];
  onRedo?: () => void;
  onDismissJob?: (jobId: string) => void;
  hasHistory: boolean;
  historyItems?: Asset[];
  hasMore?: boolean;
  historyLoading?: boolean;
  onLoadMore?: () => void;
  onOpen: (item: Asset) => void;
  onUseAssetIn?: (asset: Asset, toolId: string) => void;
  onDeleteAsset?: (asset: Asset) => void;
  /** Coordinated bulk delete with failure reporting — preferred over per-item onDeleteAsset. */
  onDeleteAssets?: (assets: Asset[]) => void;
  onSaveAsActor?: (asset: Asset) => void;
  onSaveAsSystemActor?: (asset: Asset) => void;
  isAdmin?: boolean;
  filters: Filters;
  // Project picker data — threaded to SelectionBar
  projects: import('@/app/(app)/studio/_lib/use-projects').ProjectSummary[];
  projectsLoading?: boolean;
  onAddToProject: (projectId: string, jobIds: string[], kinds: string[]) => void;
  onCreateProject: (name: string, jobIds: string[], kinds: string[]) => void;
}

export function HistoryView({ media, activeJobs, failedHistoryJobs, onRedo, onDismissJob, hasHistory, historyItems, hasMore, historyLoading, onLoadMore, onOpen, onUseAssetIn, onDeleteAsset, onDeleteAssets, onSaveAsActor, onSaveAsSystemActor, isAdmin, filters, projects, projectsLoading, onAddToProject, onCreateProject }: HistoryViewProps) {
  const groups: HistoryGroup[] = React.useMemo(() => {
    if (!historyItems || historyItems.length === 0) return [];
    return [{ day: '', items: historyItems }];
  }, [historyItems]);

  const hasActiveJobs = activeJobs.length > 0;
  const showHistory = hasHistory || hasActiveJobs;

  const active = isActive(filters);
  const filteredGroups = React.useMemo(() => {
    if (!active) return groups;
    return groups.map(g => ({
      ...g,
      items: g.items.filter((it) => matchesAsset(it, filters)),
    })).filter(g => g.items.length > 0);
  }, [groups, filters, active]);
  const totalFiltered = filteredGroups.reduce((s, g) => s + g.items.length, 0);

  // --- Selection state ---
  const [selected, setSelected] = React.useState<Set<string>>(() => new Set());
  const [isolated, setIsolated] = React.useState(false);
  const [bulkDeletePending, setBulkDeletePending] = React.useState(false);
  const lastIdxRef = React.useRef<number | null>(null);

  const clearSelection = React.useCallback(() => {
    setSelected(new Set());
    setIsolated(false);
    setBulkDeletePending(false);
    lastIdxRef.current = null;
  }, []);

  const getSelectedAssets = React.useCallback((): Asset[] => {
    const out: Asset[] = [];
    const seen = new Set<string>();
    for (const it of historyItems ?? []) {
      if (selected.has(it.id) && !seen.has(it.id)) { out.push(it); seen.add(it.id); }
    }
    // Freshly-succeeded jobs render as selectable cards before they land in history
    for (const j of activeJobs) {
      if (j.status === 'succeeded' && selected.has(j.id) && !seen.has(j.id)) {
        seen.add(j.id);
        out.push({
          id: j.id,
          src: j.result_urls?.[0] ?? '',
          kind: (j.result_type as 'image' | 'video') || 'image',
          origin: 'history',
        });
      }
    }
    return out;
  }, [historyItems, activeJobs, selected]);

  const handleBulkDownload = React.useCallback(() => {
    const assets = getSelectedAssets();
    assets.forEach(a => downloadAsset(a));
    clearSelection();
  }, [getSelectedAssets, clearSelection]);

  const handleBulkDelete = React.useCallback(() => {
    const assets = getSelectedAssets();
    if (onDeleteAssets) onDeleteAssets(assets);
    else assets.forEach(a => onDeleteAsset?.(a));
    clearSelection();
  }, [getSelectedAssets, onDeleteAssets, onDeleteAsset, clearSelection]);

  // Derive isolated from selection — no effect needed
  const effectiveIsolated = isolated && selected.size > 0;

  // Unified list: merge active jobs + failed history + succeeded history, sorted by created_at DESC
  type UnifiedItem =
    | { type: 'job'; job: JobRow; ts: number }
    | { type: 'asset'; item: Asset; idx: number; ts: number };

  const unified = React.useMemo<UnifiedItem[]>(() => {
    const items = active
      ? filteredGroups.flatMap(g => g.items)
      : (historyItems ?? []);
    const visible = effectiveIsolated
      ? items.filter(it => selected.has(it.id))
      : items;

    const list: UnifiedItem[] = [];
    const seenIds = new Set<string>();
    if (!effectiveIsolated) {
      for (const j of activeJobs) {
        list.push({ type: 'job', job: j, ts: new Date(j.created_at).getTime() });
        seenIds.add(j.id);
      }
      for (const j of (failedHistoryJobs ?? [])) {
        if (seenIds.has(j.id)) continue;
        list.push({ type: 'job', job: j, ts: new Date(j.created_at).getTime() });
        seenIds.add(j.id);
      }
    }
    for (let i = 0; i < visible.length; i++) {
      const it = visible[i];
      if (seenIds.has(it.id)) continue;
      list.push({ type: 'asset', item: it, idx: i, ts: it.createdAt ? new Date(it.createdAt).getTime() : 0 });
    }
    list.sort((a, b) => b.ts - a.ts);
    return list;
  }, [activeJobs, failedHistoryJobs, historyItems, active, filteredGroups, effectiveIsolated, selected]);

  // Selectable cards in rendered (post-sort) order — one id space: real asset/job ids.
  const orderedKeys = React.useMemo(() => {
    const keys: string[] = [];
    for (const e of unified) {
      if (e.type === 'asset') keys.push(e.item.id || String(e.idx));
      else if (e.job.status === 'succeeded' && (e.job.result_urls?.length ?? 0) > 0) keys.push(e.job.id);
    }
    return keys;
  }, [unified]);

  const ordinalByKey = React.useMemo(
    () => new Map(orderedKeys.map((k, i) => [k, i])),
    [orderedKeys],
  );

  const toggle = (item: Asset, idx: number, e: React.MouseEvent) => {
    setSelected(prev => {
      const next = new Set(prev);
      if (e?.shiftKey && lastIdxRef.current != null) {
        const [a, b] = [lastIdxRef.current, idx].sort((x, y) => x - y);
        for (let i = a; i <= b; i++) {
          if (orderedKeys[i]) next.add(orderedKeys[i]);
        }
      } else {
        const key = item._id ?? item.id;
        if (next.has(key)) next.delete(key);
        else next.add(key);
      }
      lastIdxRef.current = idx;
      return next;
    });
  };

  React.useEffect(() => {
    if (selected.size === 0) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') clearSelection();
      if ((e.metaKey || e.ctrlKey) && e.key === 'a') {
        e.preventDefault();
        setSelected(new Set(orderedKeys));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selected, clearSelection, orderedKeys]);

  // Show loading skeleton while initial fetch is in progress — prevents empty state flash
  if (historyLoading) {
    return (
      <div className="history">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="history__item" style={{ overflow: 'hidden', lineHeight: 1 }}>
            <Skeleton
              height="100%"
              width="100%"
              baseColor="#1A1A1A"
              highlightColor="#2C2C2C"
              borderRadius={0}
            />
          </div>
        ))}
      </div>
    );
  }

  if (!showHistory) return <Empty media={media} />;

  const selectMode = selected.size > 0;
  const count = selected.size;

  return (
    <div className="fade-in" data-select-mode={selectMode}>
      <AnimatePresence>
        {selectMode && (
          <SelectionBar
            count={count}
            isolated={isolated}
            onClear={clearSelection}
            onDownload={handleBulkDownload}
            onAddToProject={(projectId) => { const assets = getSelectedAssets(); onAddToProject(projectId, assets.map(a => a.id), assets.map(a => a.kind)); clearSelection(); }}
            onCreateProject={(name) => { const assets = getSelectedAssets(); onCreateProject(name, assets.map(a => a.id), assets.map(a => a.kind)); clearSelection(); }}
            projects={projects}
            projectsLoading={projectsLoading}
            onDelete={() => setBulkDeletePending(true)}
            onDeselectAll={() => { setSelected(new Set()); setIsolated(false); }}
            onToggleIsolate={() => setIsolated(v => !v)}
          />
        )}
      </AnimatePresence>
      {bulkDeletePending && (
        <ConfirmDeleteModal
          count={selected.size}
          onCancel={() => setBulkDeletePending(false)}
          onConfirm={handleBulkDelete}
        />
      )}
      {active && totalFiltered === 0 && (
        <div className="filter-empty">
          <Icon name="search_off" />
          <div className="filter-empty__title">No matches</div>
          <div className="filter-empty__sub">Try removing a filter or changing your search.</div>
        </div>
      )}
      <div className="history">
        {unified.map(entry => {
          if (entry.type === 'job') {
            return (
              <JobCard
                key={entry.job.id}
                job={entry.job}
                idx={ordinalByKey.get(entry.job.id) ?? -1}
                onDismiss={onDismissJob}
                onOpen={onOpen}
                onUseAssetIn={onUseAssetIn}
                onDeleteAsset={onDeleteAsset}
                onSaveAsActor={onSaveAsActor}
                onSaveAsSystemActor={onSaveAsSystemActor}
                isAdmin={isAdmin}
                selected={selected.has(entry.job.id)}
                onToggle={toggle}
                selectMode={selectMode}
              />
            );
          }
          const id = entry.item.id || String(entry.idx);
          return (
            <HistoryItem
              key={id}
              item={{ ...entry.item, _id: id }}
              idx={ordinalByKey.get(id) ?? entry.idx}
              onOpen={onOpen}
              onUseAssetIn={onUseAssetIn}
              onDeleteAsset={onDeleteAsset}
              onSaveAsActor={onSaveAsActor}
              onSaveAsSystemActor={onSaveAsSystemActor}
              isAdmin={isAdmin}
              selected={selected.has(id)}
              onToggle={toggle}
              selectMode={selectMode}
            />
          );
        })}
        {hasMore && !active && (
          <InfiniteScrollSentinel loading={historyLoading} onLoadMore={onLoadMore} />
        )}
      </div>
    </div>
  );
}

/** Invisible sentinel that triggers `onLoadMore` when it scrolls into view. */
function InfiniteScrollSentinel({ loading, onLoadMore }: { loading?: boolean; onLoadMore?: () => void }) {
  const ref = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const el = ref.current;
    if (!el || !onLoadMore) return;

    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting && !loading) onLoadMore(); },
      { rootMargin: '200px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [onLoadMore, loading]);

  return (
    <div ref={ref} className="history__sentinel">
      {loading && <span className="history__spinner" />}
    </div>
  );
}
