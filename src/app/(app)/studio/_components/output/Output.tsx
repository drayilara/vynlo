'use client';

import React from 'react';
import { createPortal } from 'react-dom';
import { Icon } from '@/app/(app)/studio/_components/ui/Icon';
import { HistoryView } from '@/app/(app)/studio/_components/output/HistoryView';
import { AssetBrowser } from '@/app/(app)/studio/_components/output/AssetBrowser';
import { CreateProjectModal } from '@/app/(app)/studio/_components/output/ProjectsView';
import { FilterPopover } from '@/app/(app)/studio/_components/filter/FilterPopover';
import { AppliedFilters } from '@/app/(app)/studio/_components/filter/AppliedFilters';
import { AssetModal } from '@/app/(app)/studio/_components/modal/AssetModal';
import { isActive, DEFAULT_FILTERS } from '@/app/(app)/studio/_lib/filter-utils';
import { useProjects } from '@/app/(app)/studio/_lib/use-projects';
import { useToast } from '@/lib/toast';
import capitalize from 'lodash.capitalize';
import { getInternalModelId } from '@/app/(app)/studio/_lib/payload-builders';
import type { JobRow } from '@/lib/job-engine/types';
import type { Asset, Filters } from '@/app/(app)/studio/_lib/types';

interface OutputProps {
  media: string;
  activeJobs: JobRow[];
  generate: () => void;
  onDismissJob?: (jobId: string) => void;
  hasHistory: boolean;
  history?: JobRow[];
  hasMore?: boolean;
  historyLoading?: boolean;
  onLoadMore?: () => void;
  onNavigate?: (asset: Asset) => void;
  useAssetIn?: (asset: Asset, toolId: string) => void;
  onDeleteAsset?: (asset: Asset) => void;
  onDeleteAssets?: (assets: Asset[]) => void;
  onSaveAsActor?: (asset: Asset) => void;
  onSaveAsSystemActor?: (asset: Asset) => void;
  isAdmin?: boolean;
  showResultsRef?: React.MutableRefObject<(() => void) | null>;
}

export function Output({ media, activeJobs, generate, onDismissJob, hasHistory, history, hasMore, historyLoading, onLoadMore, onNavigate, useAssetIn, onDeleteAsset, onDeleteAssets, onSaveAsActor, onSaveAsSystemActor, isAdmin, showResultsRef }: OutputProps) {
  const [openItem, setOpenItem] = React.useState<Asset | null>(null);
  const [browser, setBrowser] = React.useState<string | { projectId: string } | null>(null);
  const [scopeOpen, setScopeOpen] = React.useState(false);
  const [createModalOpen, setCreateModalOpen] = React.useState(false);
  const [filterOpen, setFilterOpen] = React.useState(false);
  const [filters, setFilters] = React.useState<Filters>(DEFAULT_FILTERS);
  const scopeBtnRef = React.useRef<HTMLButtonElement>(null);
  const filterBtnRef = React.useRef<HTMLButtonElement>(null);
  const lastScopeRef = React.useRef<string | { projectId: string } | null>(null);
  const [scopePos, setScopePos] = React.useState<{ top: number; left: number } | null>(null);
  const { showToast } = useToast();
  const { projects, loading: projectsLoading, createProject, addToProject } = useProjects();

  // Track last non-uploads browser value so toggling Uploads off returns to the right scope
  if (browser !== 'uploads') lastScopeRef.current = browser;

  // Derive scope label from current browser state
  const currentScope = browser === 'uploads' ? lastScopeRef.current : browser;
  const scopeLabel = currentScope && typeof currentScope === 'object'
    ? capitalize(projects.find(p => p.project_id === currentScope.projectId)?.project_name || 'Project')
    : 'All results';

  // Expose showResults so parent can switch to results pane (e.g. after generate)
  if (showResultsRef) showResultsRef.current = () => setBrowser(null);

  // Wrap useAssetIn to close browser after piping
  const handleUseAssetIn = React.useCallback((asset: Asset, toolId: string) => {
    useAssetIn?.(asset, toolId);
    setBrowser(null);
  }, [useAssetIn]);

  // Build the lightbox's navigable set: succeeded jobs from BOTH active cards and
  // history, deduped (active wins) and sorted newest-first — so it matches the order
  // of the openable cards in HistoryView's grid and always contains the opened item.
  const activeJobIds = React.useMemo(() => new Set(activeJobs.map(j => j.id)), [activeJobs]);
  const modalItems: Asset[] = React.useMemo(() => {
    const byId = new Map<string, JobRow>();
    for (const j of activeJobs) byId.set(j.id, j);
    for (const j of (history ?? [])) if (!byId.has(j.id)) byId.set(j.id, j);
    return [...byId.values()]
      .filter(j => j.status === 'succeeded' && j.result_urls.length > 0)
      .map(j => ({
        id: j.id,
        src: j.result_urls[0],
        coverSrc: j.cover_urls?.[0] || undefined,
        kind: (j.result_type as 'image' | 'video') || 'image',
        model: getInternalModelId(j.model_id),
        prompt: j.prompt,
        creditCost: j.credit_cost ?? undefined,
        duration: j.actual_duration_s ?? undefined,
        origin: 'history' as const,
        createdAt: j.created_at,
      }))
      .sort((a, b) => {
        const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return tb - ta;
      });
  }, [activeJobs, history]);
  // Grid list excludes active jobs (they render as their own active cards).
  const allItems: Asset[] = React.useMemo(
    () => modalItems.filter(it => !activeJobIds.has(it.id)),
    [modalItems, activeJobIds],
  );
  const failedHistoryJobs = React.useMemo(() =>
    (history ?? []).filter(j => j.status === 'failed' && !activeJobIds.has(j.id)),
    [history, activeJobIds],
  );

  // Project callbacks — called from SelectionBar (inside HistoryView) with job IDs already captured
  const handleAddToProject = React.useCallback(async (projectId: string, jobIds: string[], kinds: string[]) => {
    try {
      const result = await addToProject(projectId, jobIds);
      if (result.added === 0) {
        const label = jobIds.length === 1 ? `This ${kinds[0]} already exists` : 'These assets already exist';
        showToast(`${label} in the project`, 'warning');
      } else {
        showToast(`Added ${result.added} asset${result.added !== 1 ? 's' : ''} to project`, 'success');
      }
    } catch {
      showToast('Failed to add to project', 'error');
    }
  }, [addToProject, showToast]);

  const handleCreateProject = React.useCallback(async (name: string, jobIds: string[], kinds: string[]) => {
    try {
      const result = await createProject(name, jobIds);
      showToast(`Created "${result.name}" with ${result.added} asset${result.added !== 1 ? 's' : ''}`, 'success');
    } catch {
      showToast('Failed to create project', 'error');
    }
  }, [createProject, showToast]);

  return (
    <section className="output">
      <header className="output__header">
        <div className="output__left">
          <button
            ref={scopeBtnRef}
            type="button"
            className="output__scope-trigger"
            onClick={() => {
              if (browser === 'uploads') {
                setBrowser(lastScopeRef.current ?? null);
                return;
              }
              if (scopeOpen) {
                setScopeOpen(false);
                setScopePos(null);
              } else {
                const r = scopeBtnRef.current!.getBoundingClientRect();
                setScopePos({ top: r.bottom + 4, left: r.left });
                setScopeOpen(true);
              }
            }}
            data-active={scopeOpen}
          >
            <Icon name="history" />
            <span className="output__scope-label">{scopeLabel}</span>
            <Icon name={scopeOpen ? 'expand_less' : 'expand_more'} />
          </button>
          {scopeOpen && scopePos && createPortal(
            <>
              <div className="output__scope-backdrop" onClick={() => { setScopeOpen(false); setScopePos(null); }} />
              <div className="output__scope-dropdown popover" style={{ position: 'fixed', top: scopePos.top, left: scopePos.left, zIndex: 200 }}>
                <button
                  className="popover__item"
                  type="button"
                  data-selected={!currentScope}
                  onClick={() => { setBrowser(null); setScopeOpen(false); setScopePos(null); }}
                >
                  <Icon name="history" />
                  <span>All results</span>
                  {!currentScope && <Icon name="check" />}
                </button>
                {projects.length > 0 && <div className="popover__label">Projects</div>}
                {projects.map(p => {
                  const isActive = typeof currentScope === 'object' && currentScope?.projectId === p.project_id;
                  return (
                    <button
                      key={p.project_id}
                      className="popover__item"
                      type="button"
                      data-selected={isActive}
                      onClick={() => { setBrowser({ projectId: p.project_id }); setScopeOpen(false); setScopePos(null); }}
                    >
                      <Icon name="folder" />
                      <span>{capitalize(p.project_name)}</span>
                      {isActive && <Icon name="check" />}
                    </button>
                  );
                })}
                <button
                  className="popover__item popover__item--create"
                  type="button"
                  onClick={() => { setScopeOpen(false); setScopePos(null); setCreateModalOpen(true); }}
                >
                  <Icon name="add" />
                  <span>Create project</span>
                </button>
              </div>
            </>,
            document.body,
          )}
        </div>
        <div className="output__header-right">
          <button
            className="output__uploads-btn"
            type="button"
            onClick={() => setBrowser('uploads')}
            data-active={browser === 'uploads'}
          >
            <Icon name="upload" />
            <span>Uploads</span>
          </button>
          <button
            ref={filterBtnRef}
            className="output__iconbtn"
            title="Filter"
            onClick={() => setFilterOpen(v => !v)}
            data-active={filterOpen || isActive(filters)}
          >
            <Icon name="filter_list" />
            {isActive(filters) && !filterOpen && <span className="output__iconbtn-dot" />}
          </button>
          {filterOpen && (
            <FilterPopover
              anchorRef={filterBtnRef}
              filters={filters}
              setFilters={setFilters}
              onClose={() => setFilterOpen(false)}
            />
          )}
        </div>
      </header>

      <div className="output__body" style={{ position: 'relative' }}>
        <AppliedFilters filters={filters} setFilters={setFilters} />
        {browser ? (
          <AssetBrowser
            mode={browser}
            onUseAssetIn={handleUseAssetIn}
            onDeleteAsset={onDeleteAsset}
            filters={filters}
            onOpen={(a) => {
              if (a && (a as unknown as { _navProject?: string })._navProject) {
                setBrowser({ projectId: (a as unknown as { _navProject: string })._navProject });
                return;
              }
              setOpenItem(a);
            }}
          />
        ) : (
          <HistoryView
            media={media} activeJobs={activeJobs} failedHistoryJobs={failedHistoryJobs}
            onRedo={generate} onDismissJob={onDismissJob} hasHistory={hasHistory}
            historyItems={allItems} hasMore={hasMore} historyLoading={historyLoading}
            onLoadMore={onLoadMore} onOpen={setOpenItem} onUseAssetIn={handleUseAssetIn}
            onDeleteAsset={onDeleteAsset} onDeleteAssets={onDeleteAssets} onSaveAsActor={onSaveAsActor} onSaveAsSystemActor={onSaveAsSystemActor} isAdmin={isAdmin} filters={filters}
            projects={projects} projectsLoading={projectsLoading}
            onAddToProject={handleAddToProject} onCreateProject={handleCreateProject}
          />
        )}
      </div>

      {openItem && (
        <AssetModal
          item={openItem}
          allItems={modalItems}
          onClose={() => setOpenItem(null)}
          onNavigate={setOpenItem}
          onUseAssetIn={handleUseAssetIn}
          onDeleteAsset={onDeleteAsset}
          onSaveAsActor={onSaveAsActor}
        />
      )}

      {createModalOpen && (
        <CreateProjectModal
          onCancel={() => setCreateModalOpen(false)}
          onConfirm={async (name) => {
            setCreateModalOpen(false);
            try {
              const result = await createProject(name, []);
              setBrowser({ projectId: result.project_id });
              showToast(`Created "${result.name}"`, 'success');
            } catch {
              showToast('Failed to create project', 'error');
            }
          }}
        />
      )}
    </section>
  );
}
