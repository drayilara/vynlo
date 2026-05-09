'use client';

import React from 'react';
import capitalize from 'lodash.capitalize';
import { AnimatePresence } from 'framer-motion';
import { Icon } from '@/app/(app)/studio/_components/ui/Icon';
import { HistoryItem, ConfirmDeleteModal } from '@/app/(app)/studio/_components/output/HistoryItem';
import { SelectionBar } from '@/app/(app)/studio/_components/output/SelectionBar';
import { AssetModal } from '@/app/(app)/studio/_components/modal/AssetModal';
import { Modal, ModalTitle, ModalDescription } from '@/app/(app)/studio/_components/ui/Modal';
import { useProjects, useProjectItems } from '@/app/(app)/studio/_lib/use-projects';
import { useAssetPipe } from '@/app/(app)/studio/_lib/use-asset-pipe';
import { downloadAsset } from '@/app/(app)/studio/_lib/asset-utils';
import type { Asset } from '@/app/(app)/studio/_lib/types';

/* ── Create Project Modal ── */

function CreateProjectModal({ onConfirm, onCancel }: { onConfirm: (name: string) => void; onCancel: () => void }) {
  const [name, setName] = React.useState('');
  const handleSubmit = () => { const t = name.trim(); if (t) onConfirm(t); };

  return (
    <Modal open onOpenChange={(open) => { if (!open) onCancel(); }}>
      <div className="vc-modal__icon" style={{ color: 'var(--accent)' }}>
        <Icon name="create_new_folder" filled />
      </div>
      <ModalTitle className="vc-modal__title">Create new project</ModalTitle>
      <ModalDescription className="vc-modal__subtitle">Give your project a name to get started.</ModalDescription>
      <div className="vc-modal__body">
        <input
          autoFocus
          placeholder="Project name…"
          value={name}
          onChange={e => setName(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') handleSubmit(); }}
          className="vc-modal__input"
        />
      </div>
      <div className="vc-modal__actions">
        <button type="button" className="vc-modal__btn vc-modal__btn--ghost" onClick={onCancel}>Cancel</button>
        <button type="button" className="vc-modal__btn vc-modal__btn--primary" onClick={handleSubmit} disabled={!name.trim()}>Create project</button>
      </div>
    </Modal>
  );
}

/* ── ProjectsView ── */

interface ProjectsViewProps {
  onOpen?: (item: Asset) => void;
  initialOpenId?: string | null;
  onClear?: () => void;
}

export function ProjectsView({ initialOpenId, onClear }: ProjectsViewProps) {
  const [openId, setOpenId] = React.useState<string | null>(initialOpenId || null);
  const { projects, loading: projectsLoading, refresh: refreshProjects, createProject } = useProjects();
  const { projectName, items, loading: itemsLoading, mutate: mutateItems } = useProjectItems(openId);
  const pipeAsset = useAssetPipe();

  // Create project modal
  const [createModalOpen, setCreateModalOpen] = React.useState(false);

  // Inline rename (detail view)
  const [editing, setEditing] = React.useState(false);
  const [nameValue, setNameValue] = React.useState('');

  // Card rename (list view)
  const [renamingCardId, setRenamingCardId] = React.useState<string | null>(null);
  const [cardNameValue, setCardNameValue] = React.useState('');
  const cardInputRef = React.useRef<HTMLInputElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  // Asset modal
  const [openItem, setOpenItem] = React.useState<Asset | null>(null);

  // Selection state
  const [selected, setSelected] = React.useState<Set<string>>(() => new Set());
  const [isolated, setIsolated] = React.useState(false);
  const [bulkDeletePending, setBulkDeletePending] = React.useState(false);
  const lastIdxRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    if (initialOpenId) {
      setOpenId(initialOpenId);
      onClear?.();
    }
  }, [initialOpenId, onClear]);

  // Reset selection when switching projects
  React.useEffect(() => {
    setSelected(new Set());
    setIsolated(false);
    setBulkDeletePending(false);
    lastIdxRef.current = null;
    setOpenItem(null);
    setEditing(false);
  }, [openId]);

  // Sync name for editing
  React.useEffect(() => {
    if (projectName) setNameValue(projectName);
  }, [projectName]);

  // ── Derived ──

  const assets: Asset[] = React.useMemo(() =>
    items.map(item => ({
      id: item.id,
      src: item.result_url ?? '',
      coverSrc: item.cover_url ?? undefined,
      kind: (item.result_type as 'image' | 'video') || 'image',
      model: item.model_id ?? undefined,
      prompt: item.prompt ?? undefined,
      creditCost: item.credit_cost ?? undefined,
      origin: 'project' as const,
      createdAt: item.job_created_at ?? item.created_at,
    })).filter(a => a.src),
    [items],
  );

  const selectMode = selected.size > 0;
  const effectiveIsolated = isolated && selected.size > 0;
  const visibleAssets = effectiveIsolated ? assets.filter(a => selected.has(a.id)) : assets;

  // ── Handlers ──

  const handleCreateProject = async (name: string) => {
    setCreateModalOpen(false);
    await createProject(name, []);
    refreshProjects();
  };

  const startRename = () => {
    setEditing(true);
    setNameValue(projectName);
    requestAnimationFrame(() => inputRef.current?.select());
  };

  const commitRename = async () => {
    setEditing(false);
    const trimmed = nameValue.trim();
    if (!trimmed || trimmed === projectName || !openId) return;
    await fetch(`/api/projects/${openId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: trimmed }),
    });
    mutateItems();
    refreshProjects();
  };

  const startCardRename = (projectId: string, currentName: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setRenamingCardId(projectId);
    setCardNameValue(currentName);
    requestAnimationFrame(() => cardInputRef.current?.select());
  };

  const commitCardRename = async () => {
    const pid = renamingCardId;
    setRenamingCardId(null);
    const trimmed = cardNameValue.trim();
    if (!trimmed || !pid) return;
    await fetch(`/api/projects/${pid}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: trimmed }),
    });
    refreshProjects();
  };

  const toggle = React.useCallback((item: Asset, idx: number, e: React.MouseEvent) => {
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

  const clearSelection = React.useCallback(() => {
    setSelected(new Set());
    setIsolated(false);
    setBulkDeletePending(false);
    lastIdxRef.current = null;
  }, []);

  // Keyboard
  React.useEffect(() => {
    if (!openId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && selectMode) { clearSelection(); return; }
      if ((e.metaKey || e.ctrlKey) && e.key === 'a' && assets.length > 0) {
        e.preventDefault();
        setSelected(new Set(assets.map(a => a.id)));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openId, selectMode, assets, clearSelection]);

  // Delete items
  const deleteItem = React.useCallback(async (asset: Asset) => {
    if (!openId) return;
    await fetch(`/api/projects/${openId}/items`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ item_ids: [asset.id] }),
    });
    mutateItems();
    refreshProjects();
  }, [openId, mutateItems, refreshProjects]);

  const handleBulkDelete = React.useCallback(async () => {
    if (!openId) return;
    setBulkDeletePending(false);
    const ids = Array.from(selected);
    await fetch(`/api/projects/${openId}/items`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ item_ids: ids }),
    });
    clearSelection();
    mutateItems();
    refreshProjects();
  }, [openId, selected, clearSelection, mutateItems, refreshProjects]);

  const handleBulkDownload = React.useCallback(() => {
    assets.filter(a => selected.has(a.id)).forEach(a => downloadAsset(a));
  }, [assets, selected]);

  // Move items to another project
  const handleMoveToProject = React.useCallback(async (targetProjectId: string) => {
    if (!openId) return;
    const ids = Array.from(selected);
    await fetch(`/api/projects/${openId}/move`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ item_ids: ids, target_project_id: targetProjectId }),
    });
    clearSelection();
    mutateItems();
    refreshProjects();
  }, [openId, selected, clearSelection, mutateItems, refreshProjects]);

  const handleMoveCreateProject = React.useCallback(async (name: string) => {
    const result = await createProject(name, []);
    if (result?.project_id) {
      await handleMoveToProject(result.project_id);
    }
  }, [createProject, handleMoveToProject]);

  // Filter out current project from move targets
  const moveTargets = React.useMemo(
    () => projects.filter(p => p.project_id !== openId),
    [projects, openId],
  );

  // ── Project Detail ──

  if (openId) {
    return (
      <>
      <div className="fade-in" data-select-mode={selectMode || undefined}>
        <div className="project-detail__head">
          <button className="project-detail__back" type="button" onClick={() => setOpenId(null)}>
            <Icon name="arrow_back" />
            <span>All projects</span>
          </button>
          <div className="project-detail__title">
            {editing ? (
              <input
                ref={inputRef}
                className="project-detail__rename-input"
                value={nameValue}
                onChange={e => setNameValue(e.target.value)}
                onBlur={commitRename}
                onKeyDown={e => { if (e.key === 'Enter') commitRename(); if (e.key === 'Escape') setEditing(false); }}
              />
            ) : (
              <button type="button" className="project-detail__rename" onClick={startRename}>
                <span className="project-detail__name">{capitalize(projectName || 'Project')}</span>
                <Icon name="edit" />
              </button>
            )}
            <Icon name="fiber_manual_record" style={{ fontSize: 5 }} />
            <span className="project-detail__count">{assets.length} asset{assets.length !== 1 ? 's' : ''}</span>
          </div>
        </div>

        {itemsLoading && assets.length === 0 && (
          <div style={{ padding: '24px 12px', fontSize: 13, color: 'var(--muted)', textAlign: 'center' }}>Loading...</div>
        )}

        {!itemsLoading && assets.length === 0 && (
          <div style={{ padding: '24px 12px', fontSize: 13, color: 'var(--muted)', textAlign: 'center' }}>No assets in this project yet</div>
        )}

        {assets.length > 0 && (
          <div className="history">
            {visibleAssets.map((it, i) => (
              <HistoryItem
                key={it.id}
                item={it}
                idx={i}
                onOpen={setOpenItem}
                selected={selected.has(it.id)}
                onToggle={toggle}
                selectMode={selectMode}
                onUseAssetIn={pipeAsset}
                onDeleteAsset={deleteItem}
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
              onAddToProject={handleMoveToProject}
              onCreateProject={handleMoveCreateProject}
              projects={moveTargets}
              projectsLoading={projectsLoading}
              projectLabel="Move"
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

      </div>

      {openItem && (
        <AssetModal
          item={openItem}
          allItems={assets}
          onClose={() => setOpenItem(null)}
          onNavigate={setOpenItem}
          onUseAssetIn={(asset, toolId) => { pipeAsset(asset, toolId); setOpenItem(null); }}
          onDeleteAsset={(asset) => { deleteItem(asset); setOpenItem(null); }}
        />
      )}
      </>
    );
  }

  // ── Projects List ──

  const hasProjects = projects.length > 0;

  return (
    <>
      {projectsLoading && !hasProjects && (
        <div style={{ padding: '24px 12px', fontSize: 13, color: 'var(--muted)', textAlign: 'center' }}>Loading projects...</div>
      )}

      {!projectsLoading && !hasProjects && (
        <div className="projects-empty">
          <Icon name="folder_open" />
          <p className="projects-empty__title">You do not have any projects</p>
          <button type="button" className="projects-empty__btn" onClick={() => setCreateModalOpen(true)}>
            <Icon name="add" />
            <span>Create a project</span>
          </button>
        </div>
      )}

      {hasProjects && (
        <div className="projects fade-in">
          <button className="project-card project-card--new" type="button" onClick={() => setCreateModalOpen(true)}>
            <Icon name="create_new_folder" />
            <span style={{ fontSize: 13, fontWeight: 600 }}>Create a project</span>
          </button>
          {projects.map((p) => {
            const cover = p.thumbs?.[0];
            const isRenaming = renamingCardId === p.project_id;
            return (
              <button key={p.project_id} className="project-card" type="button" onClick={() => { if (!isRenaming) setOpenId(p.project_id); }}>
                <div className={'project-card__cover' + (cover ? '' : ' project-card__cover--empty')}>
                  {cover ? <img src={cover} alt="" /> : <Icon name="folder" />}
                </div>
                <div className="project-card__meta">
                  {isRenaming ? (
                    <input
                      ref={cardInputRef}
                      className="project-card__rename-input"
                      value={cardNameValue}
                      onChange={e => setCardNameValue(e.target.value)}
                      onBlur={commitCardRename}
                      onKeyDown={e => { if (e.key === 'Enter') commitCardRename(); if (e.key === 'Escape') setRenamingCardId(null); }}
                      onClick={e => e.stopPropagation()}
                    />
                  ) : (
                    <span className="project-card__name-row">
                      <span className="project-card__edit" role="button" tabIndex={0} onClick={e => startCardRename(p.project_id, p.project_name, e)}>
                        <Icon name="edit" />
                      </span>
                      <span className="project-card__name">{capitalize(p.project_name)}</span>
                    </span>
                  )}
                  <span className="project-card__count">{p.count} asset{p.count !== 1 ? 's' : ''}</span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {createModalOpen && (
        <CreateProjectModal
          onConfirm={handleCreateProject}
          onCancel={() => setCreateModalOpen(false)}
        />
      )}
    </>
  );
}
