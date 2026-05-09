'use client';

import React, { useRef, useState, useCallback } from 'react';
import { AnimatePresence } from 'framer-motion';
import { MediaSection } from '@/app/(app)/studio/_components/output/MediaSection';
import { HistoryItem, ConfirmDeleteModal } from '@/app/(app)/studio/_components/output/HistoryItem';
import { SelectionBar } from '@/app/(app)/studio/_components/output/SelectionBar';
import { AssetModal } from '@/app/(app)/studio/_components/modal/AssetModal';
import { Icon } from '@/app/(app)/studio/_components/ui/Icon';
import { useUploads } from '@/app/(app)/studio/_lib/use-uploads';
import { useAssetPipe } from '@/app/(app)/studio/_lib/use-asset-pipe';
import { downloadAsset } from '@/app/(app)/studio/_lib/asset-utils';
import { getWorkspaceId } from '@/app/(app)/studio/_lib/workspace';
import type { Asset } from '@/app/(app)/studio/_lib/types';

const ACCEPTED_TYPES = ['image/png', 'image/jpeg'];
const MAX_SIZE = 50 * 1024 * 1024; // 50MB
const ACCEPT_STR = '.png,.jpg,.jpeg';

export default function UploadsPage() {
  const { uploads, loading, mutate } = useUploads();
  const pipeAsset = useAssetPipe();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const dragDepth = useRef(0);

  // Modal state
  const [openItem, setOpenItem] = useState<Asset | null>(null);

  // Selection state
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [isolated, setIsolated] = useState(false);
  const [bulkDeletePending, setBulkDeletePending] = useState(false);
  const lastIdxRef = useRef<number | null>(null);

  const assets: Asset[] = uploads.map(u => ({
    id: u.id,
    src: u.public_url,
    kind: u.type as 'image' | 'video',
    name: u.filename,
    origin: 'upload' as const,
  }));

  const selectMode = selected.size > 0;
  const effectiveIsolated = isolated && selected.size > 0;
  const visibleAssets = effectiveIsolated ? assets.filter(a => selected.has(a.id)) : assets;

  // ── Upload logic ──

  const uploadFiles = useCallback(async (files: FileList | File[]) => {
    const valid = Array.from(files).filter(f => {
      if (!ACCEPTED_TYPES.includes(f.type)) return false;
      if (f.size > MAX_SIZE) return false;
      return true;
    });
    if (valid.length === 0) return;

    setUploading(true);
    try {
      const wsId = await getWorkspaceId();
      await Promise.all(valid.map(async (file) => {
        const fd = new FormData();
        fd.append('file', file);
        fd.append('type', 'image');
        fd.append('workspace_id', wsId);
        await fetch('/api/upload', { method: 'POST', body: fd });
      }));
      await mutate();
    } finally {
      setUploading(false);
    }
  }, [mutate]);

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.length) {
      uploadFiles(e.target.files);
      e.target.value = '';
    }
  }, [uploadFiles]);

  const openPicker = () => fileInputRef.current?.click();

  // ── Drag & drop ──

  const handleDragEnter = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    dragDepth.current++;
    if (dragDepth.current === 1) setDragOver(true);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    dragDepth.current--;
    if (dragDepth.current === 0) setDragOver(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    dragDepth.current = 0;
    setDragOver(false);
    if (e.dataTransfer.files?.length) {
      uploadFiles(e.dataTransfer.files);
    }
  }, [uploadFiles]);

  // ── Selection ──

  const toggle = useCallback((item: Asset, idx: number, e: React.MouseEvent) => {
    setSelected(prev => {
      const next = new Set(prev);
      if (e.shiftKey && lastIdxRef.current != null) {
        const lo = Math.min(lastIdxRef.current, idx);
        const hi = Math.max(lastIdxRef.current, idx);
        for (let i = lo; i <= hi; i++) {
          if (visibleAssets[i]) next.add(visibleAssets[i].id);
        }
      } else {
        if (next.has(item.id)) next.delete(item.id);
        else next.add(item.id);
      }
      lastIdxRef.current = idx;
      return next;
    });
  }, [visibleAssets]);

  const clearSelection = useCallback(() => {
    setSelected(new Set());
    setIsolated(false);
    setBulkDeletePending(false);
    lastIdxRef.current = null;
  }, []);

  // Keyboard shortcuts
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && selectMode) { clearSelection(); return; }
      if ((e.metaKey || e.ctrlKey) && e.key === 'a' && assets.length > 0) {
        e.preventDefault();
        setSelected(new Set(assets.map(a => a.id)));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectMode, assets, clearSelection]);

  // ── Delete ──

  const deleteUpload = useCallback(async (asset: Asset) => {
    await fetch(`/api/uploads/${asset.id}`, { method: 'DELETE' });
    await mutate();
  }, [mutate]);

  const handleBulkDelete = useCallback(async () => {
    setBulkDeletePending(false);
    const ids = Array.from(selected);
    await Promise.all(ids.map(id => fetch(`/api/uploads/${id}`, { method: 'DELETE' })));
    clearSelection();
    await mutate();
  }, [selected, clearSelection, mutate]);

  const handleBulkDownload = useCallback(() => {
    assets.filter(a => selected.has(a.id)).forEach(a => downloadAsset(a));
  }, [assets, selected]);

  const hasUploads = assets.length > 0;

  return (
    <MediaSection title="My Uploads" subtitle="Your source files — bring your own images.">
      <input
        ref={fileInputRef}
        type="file"
        accept={ACCEPT_STR}
        multiple
        onChange={handleFileChange}
        style={{ display: 'none' }}
      />

      <div
        className="uploads-page"
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        data-select-mode={selectMode || undefined}
      >
        {/* Drag overlay */}
        {dragOver && (
          <div className="uploads-page__overlay">
            <div className="uploads-page__overlay-inner">
              <Icon name="cloud_upload" />
              <span>Drop to upload</span>
            </div>
          </div>
        )}

        {loading && !hasUploads && (
          <div className="uploads-page__loading">Loading uploads...</div>
        )}

        {!loading && !hasUploads && (
          <button
            type="button"
            className="uploads-page__dropzone"
            onClick={openPicker}
          >
            <Icon name="cloud_upload" />
            <p className="uploads-page__dropzone-text">
              Drop images here, or <span className="uploads-page__browse">browse files</span>
            </p>
            <p className="uploads-page__dropzone-hint">PNG, JPG &middot; up to 50 MB</p>
          </button>
        )}

        {hasUploads && (
          <div className="history">
            {/* Upload button as first card */}
            <button
              className="upload-card upload-card--new"
              type="button"
              onClick={openPicker}
              disabled={uploading}
            >
              <Icon name="cloud_upload" />
              <span>{uploading ? 'Uploading...' : 'Upload images'}</span>
            </button>
            {visibleAssets.map((a, i) => (
              <HistoryItem
                key={a.id}
                item={a}
                idx={i}
                onOpen={setOpenItem}
                selected={selected.has(a.id)}
                onToggle={toggle}
                selectMode={selectMode}
                onUseAssetIn={pipeAsset}
                onDeleteAsset={deleteUpload}
              />
            ))}
          </div>
        )}

        {/* Selection bar */}
        <AnimatePresence>
          {selectMode && (
            <SelectionBar
              count={selected.size}
              isolated={effectiveIsolated}
              onClear={clearSelection}
              onDownload={handleBulkDownload}
              onDelete={() => setBulkDeletePending(true)}
              onDeselectAll={clearSelection}
              onToggleIsolate={() => setIsolated(v => !v)}
              showProjectActions={false}
              deletePrimary
            />
          )}
        </AnimatePresence>

        {/* Bulk delete confirmation */}
        {bulkDeletePending && (
          <ConfirmDeleteModal
            count={selected.size}
            onCancel={() => setBulkDeletePending(false)}
            onConfirm={handleBulkDelete}
          />
        )}
      </div>

      {/* Asset modal */}
      {openItem && (
        <AssetModal
          item={openItem}
          allItems={assets}
          onClose={() => setOpenItem(null)}
          onNavigate={setOpenItem}
          onUseAssetIn={(asset, toolId) => { pipeAsset(asset, toolId); setOpenItem(null); }}
          onDeleteAsset={(asset) => { deleteUpload(asset); setOpenItem(null); }}
          hidePrompt
          hideDetails
          primaryToolId="video-create"
        />
      )}
    </MediaSection>
  );
}
