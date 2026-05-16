'use client';

import React from 'react';
import { Icon } from '@/app/(app)/studio/_components/ui/Icon';
import { HistoryView } from '@/app/(app)/studio/_components/output/HistoryView';
import { UseAssetPopover } from '@/app/(app)/studio/_components/output/UseAssetPopover';
import { AssetBrowser } from '@/app/(app)/studio/_components/output/AssetBrowser';
import { FilterPopover } from '@/app/(app)/studio/_components/filter/FilterPopover';
import { AppliedFilters } from '@/app/(app)/studio/_components/filter/AppliedFilters';
import { AssetModal } from '@/app/(app)/studio/_components/modal/AssetModal';
import { isActive, DEFAULT_FILTERS } from '@/app/(app)/studio/_lib/filter-utils';
import { useProjects } from '@/app/(app)/studio/_lib/use-projects';
import { useToast } from '@/lib/toast';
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
  onSaveAsActor?: (asset: Asset) => void;
  onSaveAsSystemActor?: (asset: Asset) => void;
  isAdmin?: boolean;
  showResultsRef?: React.MutableRefObject<(() => void) | null>;
}

export function Output({ media, activeJobs, generate, onDismissJob, hasHistory, history, hasMore, historyLoading, onLoadMore, onNavigate, useAssetIn, onDeleteAsset, onSaveAsActor, onSaveAsSystemActor, isAdmin, showResultsRef }: OutputProps) {
  const [openItem, setOpenItem] = React.useState<Asset | null>(null);
  const [useAssetOpen, setUseAssetOpen] = React.useState(false);
  const [browser, setBrowser] = React.useState<string | { projectId: string } | null>(null);
  const [filterOpen, setFilterOpen] = React.useState(false);
  const [filters, setFilters] = React.useState<Filters>(DEFAULT_FILTERS);
  const useAssetBtnRef = React.useRef<HTMLButtonElement>(null);
  const filterBtnRef = React.useRef<HTMLButtonElement>(null);
  const { showToast } = useToast();
  const { projects, loading: projectsLoading, createProject, addToProject } = useProjects();

  // Expose showResults so parent can switch to results pane (e.g. after generate)
  React.useEffect(() => {
    if (showResultsRef) {
      showResultsRef.current = () => setBrowser(null);
    }
  }, [showResultsRef]);

  // Wrap useAssetIn to close browser/popover after piping
  const handleUseAssetIn = React.useCallback((asset: Asset, toolId: string) => {
    useAssetIn?.(asset, toolId);
    setBrowser(null);
    setUseAssetOpen(false);
  }, [useAssetIn]);

  // Build history items from DB, excluding jobs currently shown as active cards
  const activeJobIds = React.useMemo(() => new Set(activeJobs.map(j => j.id)), [activeJobs]);
  const historyExcludingActive = React.useMemo(() =>
    (history ?? []).filter(j => !activeJobIds.has(j.id)),
    [history, activeJobIds],
  );
  const allItems: Asset[] = React.useMemo(() =>
    historyExcludingActive
      .filter(j => j.status === 'succeeded' && j.result_urls.length > 0)
      .map(j => ({
        id: j.id,
        src: j.result_urls[0],
        coverSrc: j.cover_urls?.[0] || undefined,
        kind: (j.result_type as 'image' | 'video') || 'image',
        model: j.model_id,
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
      }),
    [historyExcludingActive],
  );
  const failedHistoryJobs = React.useMemo(() =>
    historyExcludingActive.filter(j => j.status === 'failed'),
    [historyExcludingActive],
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
            type="button"
            className={'output__title' + (browser ? ' output__title--clickable' : '')}
            onClick={() => { if (browser) setBrowser(null); }}
            disabled={!browser}
            title={browser ? 'Back to results' : undefined}
          >
            <Icon name="history" />
            <span>Results</span>
          </button>
        </div>
        <div className="output__header-right">
          <button
            ref={useAssetBtnRef}
            className="output__use-asset"
            type="button"
            onClick={() => setUseAssetOpen(v => !v)}
            data-active={useAssetOpen}
            data-tip="Use an upload or project asset"
          >
            <Icon name="photo_library" />
            <span>Uploads &amp; Projects</span>
          </button>
          {useAssetOpen && (
            <UseAssetPopover
              onClose={() => setUseAssetOpen(false)}
              anchorRef={useAssetBtnRef}
              onUseAssetIn={handleUseAssetIn}
              onSeeAll={(m) => setBrowser(m === 'uploads' || m === 'projects' ? m : m)}
            />
          )}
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
            onClose={() => setBrowser(null)}
            onUseAssetIn={handleUseAssetIn}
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
            onDeleteAsset={onDeleteAsset} onSaveAsActor={onSaveAsActor} onSaveAsSystemActor={onSaveAsSystemActor} isAdmin={isAdmin} filters={filters}
            projects={projects} projectsLoading={projectsLoading}
            onAddToProject={handleAddToProject} onCreateProject={handleCreateProject}
          />
        )}
      </div>

      {openItem && (
        <AssetModal
          item={openItem}
          allItems={allItems}
          onClose={() => setOpenItem(null)}
          onNavigate={setOpenItem}
          onUseAssetIn={handleUseAssetIn}
          onDeleteAsset={onDeleteAsset}
          onSaveAsActor={onSaveAsActor}
        />
      )}
    </section>
  );
}
