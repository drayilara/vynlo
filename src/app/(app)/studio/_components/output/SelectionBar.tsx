'use client';

import React from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { Icon } from '@/app/(app)/studio/_components/ui/Icon';
import { Modal, ModalTitle, ModalDescription } from '@/app/(app)/studio/_components/ui/Modal';
import type { ProjectSummary } from '@/app/(app)/studio/_lib/use-projects';

/* ── Create Project Modal ── */

function CreateProjectModal({ onConfirm, onCancel }: { onConfirm: (name: string) => void; onCancel: () => void }) {
  const [name, setName] = React.useState('');

  const handleSubmit = () => {
    const trimmed = name.trim();
    if (trimmed) onConfirm(trimmed);
  };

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

/* ── SelectionBar ── */

interface SelectionBarProps {
  count: number;
  isolated: boolean;
  onClear: () => void;
  onDownload: () => void;
  onAddToProject?: (projectId: string) => void;
  onCreateProject?: (name: string) => void;
  projects?: ProjectSummary[];
  projectsLoading?: boolean;
  onDelete: () => void;
  onDeselectAll: () => void;
  onToggleIsolate: () => void;
  showProjectActions?: boolean;
  deletePrimary?: boolean;
  projectLabel?: string;
}

export function SelectionBar({ count, isolated, onClear, onDownload, onAddToProject, onCreateProject, projects = [], projectsLoading, onDelete, onDeselectAll, onToggleIsolate, showProjectActions = true, deletePrimary, projectLabel = 'Add to project' }: SelectionBarProps) {
  const label = count === 1 ? '1 asset selected' : `${count} assets selected`;
  const deleteLabel = count === 1 ? 'Delete asset' : `Delete ${count} assets`;
  const [pos, setPos] = React.useState<{ bottom: number; left: number }>({ bottom: 24, left: 0 });

  // Delete menu state
  const [menuOpen, setMenuOpen] = React.useState(false);
  const menuRef = React.useRef<HTMLDivElement>(null);
  const moreRef = React.useRef<HTMLButtonElement>(null);

  // Project picker state
  const [pickerOpen, setPickerOpen] = React.useState(false);
  const pickerRef = React.useRef<HTMLDivElement>(null);
  const pickerBtnRef = React.useRef<HTMLButtonElement>(null);
  const [pickerQuery, setPickerQuery] = React.useState('');
  const [createModalOpen, setCreateModalOpen] = React.useState(false);

  // Center within the .output pane (or .media-section on uploads page)
  React.useLayoutEffect(() => {
    const pane = document.querySelector('.output') || document.querySelector('.media-section');
    if (!pane) return;
    const update = () => {
      const r = pane.getBoundingClientRect();
      setPos({ bottom: 24, left: r.left + r.width / 2 });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(pane);
    window.addEventListener('scroll', update, true);
    return () => { ro.disconnect(); window.removeEventListener('scroll', update, true); };
  }, []);

  // Close delete menu on outside click
  React.useEffect(() => {
    if (!menuOpen) return;
    const h = (e: MouseEvent) => {
      if (menuRef.current?.contains(e.target as Node)) return;
      if (moreRef.current?.contains(e.target as Node)) return;
      setMenuOpen(false);
    };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [menuOpen]);

  // Close project picker on outside click
  React.useEffect(() => {
    if (!pickerOpen) return;
    const h = (e: MouseEvent) => {
      if (pickerRef.current?.contains(e.target as Node)) return;
      if (pickerBtnRef.current?.contains(e.target as Node)) return;
      setPickerOpen(false);
    };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [pickerOpen]);

  const handleDeleteClick = () => {
    onDelete();
    setMenuOpen(false);
  };

  const handlePickProject = (projectId: string) => {
    setPickerOpen(false);
    setPickerQuery('');
    onAddToProject?.(projectId);
  };

  const handleCreateConfirm = (name: string) => {
    setCreateModalOpen(false);
    setPickerOpen(false);
    setPickerQuery('');
    onCreateProject?.(name);
  };

  const filtered = projects.filter(p =>
    p.project_name.toLowerCase().includes(pickerQuery.toLowerCase()),
  );

  return createPortal(
    <>
      <motion.div
        className="selection-bar"
        role="toolbar"
        aria-label="Selection actions"
        style={{ position: 'fixed', bottom: pos.bottom, left: pos.left, x: '-50%' }}
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 16 }}
      >
        {/* Count chip — toggles isolation */}
        <button
          type="button"
          className="selection-bar__count"
          data-isolated={isolated || undefined}
          data-tip={isolated ? 'Click to show all results' : 'Click to see all selected'}
          onClick={onToggleIsolate}
        >{label}</button>

        {/* Download — icon only */}
        <button type="button" className="selection-bar__icon-btn" onClick={onDownload} title="Download">
          <Icon name="download" />
        </button>

        {/* Add to project — with inline picker */}
        {showProjectActions && (
          <div className="selection-bar__project-wrap">
            <button
              ref={pickerBtnRef}
              type="button"
              className="selection-bar__primary"
              onClick={() => { setPickerOpen(v => !v); setPickerQuery(''); }}
              data-active={pickerOpen || undefined}
            >
              <Icon name="create_new_folder" /> <span>{projectLabel}</span>
            </button>
            {pickerOpen && (
              <div className="selection-bar__menu selection-bar__menu--picker" ref={pickerRef} role="menu">
                <div className="selection-bar__picker-label">Save to project</div>
                <div style={{ padding: '0 8px 6px' }}>
                  <input
                    autoFocus
                    placeholder="Search projects…"
                    value={pickerQuery}
                    onChange={e => setPickerQuery(e.target.value)}
                    className="selection-bar__picker-input"
                  />
                </div>
                <div style={{ maxHeight: 200, overflowY: 'auto' }}>
                  {projectsLoading && (
                    <div className="selection-bar__picker-empty">Loading…</div>
                  )}
                  {!projectsLoading && projects.length === 0 && (
                    <div className="selection-bar__picker-empty">No projects yet</div>
                  )}
                  {!projectsLoading && filtered.length === 0 && projects.length > 0 && (
                    <div className="selection-bar__picker-empty">No matching projects</div>
                  )}
                  {filtered.map(p => (
                    <button key={p.project_id} type="button" className="selection-bar__menu-item" onClick={() => handlePickProject(p.project_id)} role="menuitem">
                      <Icon name="folder" />
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 1, flex: 1, textAlign: 'left' }}>
                        <span style={{ fontSize: 13, fontWeight: 600 }}>{p.project_name}</span>
                        <span style={{ fontSize: 11, color: 'var(--muted)' }}>{p.count} assets</span>
                      </div>
                    </button>
                  ))}
                </div>
                <div className="selection-bar__picker-sep" />
                <button type="button" className="selection-bar__menu-item" onClick={() => setCreateModalOpen(true)} role="menuitem">
                  <Icon name="add" />
                  <span>Create new project</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* Delete — inline when primary, otherwise in overflow menu */}
        {deletePrimary ? (
          <button type="button" className="selection-bar__icon-btn selection-bar__icon-btn--danger" onClick={handleDeleteClick} title={deleteLabel}>
            <Icon name="delete" />
          </button>
        ) : (
          <div className="selection-bar__more-wrap">
            <button
              ref={moreRef}
              type="button"
              className="selection-bar__icon-btn"
              onClick={() => setMenuOpen(v => !v)}
              title="More actions"
              data-active={menuOpen || undefined}
            >
              <Icon name="more_horiz" />
            </button>
            {menuOpen && (
              <div className="selection-bar__menu" ref={menuRef} role="menu">
                <button
                  type="button"
                  className="selection-bar__menu-item selection-bar__menu-item--danger"
                  onClick={handleDeleteClick}
                  role="menuitem"
                >
                  <Icon name="delete" />
                  <span>{deleteLabel}</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* Deselect all */}
        <button type="button" className="selection-bar__deselect" onClick={onDeselectAll}>
          Deselect all
        </button>
      </motion.div>

      {createModalOpen && (
        <CreateProjectModal
          onConfirm={handleCreateConfirm}
          onCancel={() => setCreateModalOpen(false)}
        />
      )}
    </>,
    document.body
  );
}
