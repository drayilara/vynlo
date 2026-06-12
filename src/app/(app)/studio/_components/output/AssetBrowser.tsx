'use client';

import React from 'react';
import { toast } from 'sonner';
import { AnimatePresence } from 'framer-motion';
import { Icon } from '@/app/(app)/studio/_components/ui/Icon';
import { HistoryItem, ConfirmDeleteModal } from '@/app/(app)/studio/_components/output/HistoryItem';
import { SelectionBar } from '@/app/(app)/studio/_components/output/SelectionBar';
import { isActive, matchesAsset } from '@/app/(app)/studio/_lib/filter-utils';
import { useAssetSelection } from '@/app/(app)/studio/_lib/use-asset-selection';
import { downloadAsset } from '@/app/(app)/studio/_lib/asset-utils';
import { useUploads } from '@/app/(app)/studio/_lib/use-uploads';
import { useProjects, useProjectItems } from '@/app/(app)/studio/_lib/use-projects';
import { useImageUpload } from '@/app/(app)/studio/_lib/use-image-upload';
import capitalize from 'lodash.capitalize';
import { getInternalModelId } from '@/app/(app)/studio/_lib/payload-builders';
import type { Asset, Filters } from '@/app/(app)/studio/_lib/types';

const NOOP_OPEN = () => {};

/* ---- AssetBrowser ---- */
interface AssetBrowserProps {
  mode: string | { projectId: string };
  onOpen?: (asset: Asset) => void;
  onUseAssetIn?: (asset: Asset, toolId: string) => void;
  onDeleteAsset?: (asset: Asset) => void;
  filters: Filters;
}

export function AssetBrowser({ mode, onOpen, onUseAssetIn, onDeleteAsset, filters }: AssetBrowserProps) {
  const isProjectDetail = typeof mode === 'object' && 'projectId' in mode;
  const projectId = isProjectDetail ? (mode as { projectId: string }).projectId : null;
  const isUploads = mode === 'uploads';

  const { uploads, mutate } = useUploads();
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const { uploadFiles, uploading, ACCEPT_STR } = useImageUpload(mutate);

  const handleDelete = React.useCallback(async (asset: Asset) => {
    if (asset.origin === 'upload') {
      const res = await fetch(`/api/uploads/${asset.id}`, { method: 'DELETE' });
      if (!res.ok) toast.error('Failed to delete');
      await mutate();
    } else {
      onDeleteAsset?.(asset);
    }
  }, [onDeleteAsset, mutate]);

  const { projects } = useProjects();
  const { items: projectItems, loading: projectItemsLoading } = useProjectItems(projectId);

  const active = isActive(filters);

  const uploadAssets = React.useMemo(() => {
    if (!isUploads) return [];
    let arr: Asset[] = uploads.map(u => ({
      id: u.id, src: u.public_url, kind: u.type as 'image' | 'video', name: u.filename, origin: 'upload' as const,
      createdAt: u.created_at,
    }));
    if (active) arr = arr.filter(a => matchesAsset(a, filters));
    return arr;
  }, [isUploads, uploads, active, filters]);

  const sel = useAssetSelection(uploadAssets, isUploads);

  const handleBulkDownload = React.useCallback(() => {
    uploadAssets.filter(a => sel.selected.has(a.id)).forEach(a => downloadAsset(a));
  }, [uploadAssets, sel.selected]);

  const handleBulkDelete = React.useCallback(async () => {
    const ids = Array.from(sel.selected);
    const results = await Promise.allSettled(ids.map(async (id) => {
      const res = await fetch(`/api/uploads/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
    }));
    sel.clear();
    await mutate();
    const failed = results.filter(r => r.status === 'rejected').length;
    if (failed > 0) toast.error(`Failed to delete ${failed} of ${ids.length}`);
  }, [sel, mutate]);

  let items: Asset[] | null = null;

  if (isUploads) {
    items = sel.visible;
  } else if (isProjectDetail) {
    // Single pass: map, filter empty src, and apply filters together
    const mapped: Asset[] = [];
    for (const item of projectItems) {
      if (!item.result_url) continue;
      const a: Asset = {
        id: item.id,
        src: item.result_url,
        coverSrc: item.cover_url ?? undefined,
        kind: (item.result_type as 'image' | 'video') || 'image',
        model: item.model_id ? getInternalModelId(item.model_id) : undefined,
        prompt: item.prompt ?? undefined,
        origin: 'project' as const,
        createdAt: item.job_created_at ?? item.created_at,
      };
      if (!active || matchesAsset(a, filters)) mapped.push(a);
    }
    items = mapped;
  }

  return (
    <div className="asset-browser fade-in">
      {isUploads && (
        <input
          ref={fileInputRef}
          type="file"
          accept={ACCEPT_STR}
          multiple
          onChange={(e) => { if (e.target.files?.length) { uploadFiles(e.target.files); e.target.value = ''; } }}
          style={{ display: 'none' }}
        />
      )}

      {mode === 'projects' ? (
        projects.length === 0 ? (
          <div className="filter-empty">
            <Icon name="search_off" />
            <div className="filter-empty__title">No projects yet</div>
            <div className="filter-empty__sub">Select assets and use &ldquo;Add to project&rdquo; to create one.</div>
          </div>
        ) : (
          <div className="asset-browser__projects">
            {projects.map((p) => (
              <button
                key={p.project_id}
                className="asset-browser__project"
                type="button"
                onClick={() => onOpen?.({ _navProject: p.project_id } as unknown as Asset)}
              >
                <div className="asset-browser__project-cover asset-browser__project-cover--folder">
                  <Icon name="folder" />
                </div>
                <div className="asset-browser__project-meta">
                  <span className="asset-browser__project-name">{capitalize(p.project_name)}</span>
                  <span className="asset-browser__project-count">{p.count} assets</span>
                </div>
              </button>
            ))}
          </div>
        )
      ) : isProjectDetail && projectItemsLoading ? (
        <div style={{ padding: '24px 12px', fontSize: 13, color: 'var(--muted)', textAlign: 'center' }}>Loading…</div>
      ) : items && items.length === 0 ? (
        <div className="filter-empty">
          <Icon name="search_off" />
          <div className="filter-empty__title">No matches</div>
          <div className="filter-empty__sub">Try removing a filter or changing your search.</div>
        </div>
      ) : (
        <div className="history asset-browser__grid">
          {isUploads && (
            <button className="upload-card upload-card--new" type="button" onClick={() => fileInputRef.current?.click()} disabled={uploading}>
              <Icon name={uploading ? 'progress_activity' : 'cloud_upload'} />
              <span>{uploading ? 'Uploading…' : 'Upload media'}</span>
            </button>
          )}
          {items && items.map((a, i) => (
            <HistoryItem
              key={a.id}
              item={a}
              idx={i}
              onOpen={onOpen || NOOP_OPEN}
              onUseAssetIn={onUseAssetIn}
              onDeleteAsset={handleDelete}
              {...(isUploads && {
                selected: sel.selected.has(a.id),
                selectMode: sel.selectMode,
                onToggle: sel.toggle,
              })}
            />
          ))}
        </div>
      )}

      <AnimatePresence>
        {isUploads && sel.selectMode && (
          <SelectionBar
            count={sel.selected.size}
            isolated={sel.isolated}
            onClear={sel.clear}
            onDownload={handleBulkDownload}
            onDelete={() => sel.setBulkDeletePending(true)}
            onDeselectAll={sel.clear}
            onToggleIsolate={sel.toggleIsolate}
            showProjectActions={false}
            deletePrimary
          />
        )}
      </AnimatePresence>

      {isUploads && sel.bulkDeletePending && (
        <ConfirmDeleteModal
          count={sel.selected.size}
          onCancel={() => sel.setBulkDeletePending(false)}
          onConfirm={handleBulkDelete}
        />
      )}
    </div>
  );
}
