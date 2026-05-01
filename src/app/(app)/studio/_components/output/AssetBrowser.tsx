'use client';

import React from 'react';
import { Icon } from '@/app/(app)/studio/_components/ui/Icon';
import { HistoryItem } from '@/app/(app)/studio/_components/output/HistoryItem';
import { isActive } from '@/app/(app)/studio/_lib/filter-utils';
import { useUploads } from '@/app/(app)/studio/_lib/use-uploads';
import { useProjects, useProjectItems } from '@/app/(app)/studio/_lib/use-projects';
import capitalize from 'lodash.capitalize';
import type { Asset, Filters } from '@/app/(app)/studio/_lib/types';

/* ---- AssetBrowser ---- */
interface AssetBrowserProps {
  mode: string | { projectId: string };
  onClose: () => void;
  onOpen?: (asset: Asset) => void;
  onUseAssetIn?: (asset: Asset, toolId: string) => void;
  filters: Filters;
}

export function AssetBrowser({ mode, onClose, onOpen, onUseAssetIn, filters }: AssetBrowserProps) {
  const isProjectDetail = typeof mode === 'object' && 'projectId' in mode;
  const projectId = isProjectDetail ? (mode as { projectId: string }).projectId : null;

  const { uploads } = useUploads();
  const { projects } = useProjects();
  const { projectName, items: projectItems, loading: projectItemsLoading } = useProjectItems(projectId);

  const active = isActive(filters);

  let title: string;
  let subtitle: string;
  let items: Asset[] | null = null;

  if (mode === 'uploads') {
    title = 'All uploads';
    subtitle = 'Drag any asset onto a tool\u2019s attachment (e.g. start frame) slot to use it.';
    items = uploads.map(u => ({
      id: u.id, src: u.public_url, kind: u.type as 'image' | 'video', name: u.filename, origin: 'upload' as const,
    }));
    if (active) {
      items = items.filter(a => {
        if (filters.typeId !== 'all' && a.kind !== filters.typeId) return false;
        return true;
      });
    }
  } else if (mode === 'projects') {
    title = 'All projects';
    subtitle = 'Pick a project to browse its assets.';
    items = null;
  } else if (isProjectDetail) {
    title = capitalize(projectName || 'Project');
    subtitle = projectItems.length > 0
      ? `${projectItems.length} assets \u00B7 Drag any asset onto a tool\u2019s attachment slot to use it.`
      : '';
    items = projectItems.map(item => ({
      id: item.id,
      src: item.result_url ?? '',
      coverSrc: item.cover_url ?? undefined,
      kind: (item.result_type as 'image' | 'video') || 'image',
      model: item.model_id ?? undefined,
      prompt: item.prompt ?? undefined,
      origin: 'project' as const,
    })).filter(a => a.src);
    if (active) {
      items = items.filter(a => {
        if (filters.typeId !== 'all' && a.kind !== filters.typeId) return false;
        return true;
      });
    }
  } else {
    title = '';
    subtitle = '';
  }

  const projectList = mode === 'projects'
    ? projects
    : [];

  return (
    <div className="asset-browser fade-in">
      <header className="asset-browser__head">
        <button
          className="asset-browser__back"
          type="button"
          onClick={onClose}
          aria-label="Back to results"
        >
          <Icon name="arrow_back" /> <span>Back to results</span>
        </button>
        <div className="asset-browser__title-wrap">
          <div className="asset-browser__title">{title}</div>
          <div className="asset-browser__subtitle">{subtitle}</div>
        </div>
      </header>

      {mode === 'projects' ? (
        projectList.length === 0 ? (
          <div className="filter-empty">
            <Icon name="search_off" />
            <div className="filter-empty__title">{projects.length === 0 ? 'No projects yet' : 'No matching projects'}</div>
            <div className="filter-empty__sub">{projects.length === 0 ? 'Select assets and use "Add to project" to create one.' : 'Try removing a filter or changing your search.'}</div>
          </div>
        ) : (
          <div className="asset-browser__projects">
            {projectList.map((p) => (
              <button
                key={p.project_id}
                className="asset-browser__project"
                type="button"
                onClick={() => onOpen?.({ _navProject: p.project_id } as unknown as Asset)}
              >
                <div className="asset-browser__project-cover">
                  {(p.thumbs ?? []).slice(0, 3).map((t, i) => (
                    <img key={i} src={t} alt="" />
                  ))}
                  {Array.from({ length: Math.max(0, 3 - (p.thumbs?.length ?? 0)) }, (_, i) => (
                    <div key={`empty-${i}`} style={{ background: 'var(--surface-low)', width: '100%', height: '100%' }} />
                  ))}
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
          {items && items.map((a) => (
            <HistoryItem
              key={a.id}
              item={a}
              onOpen={onOpen || (() => {})}
              onUseAssetIn={onUseAssetIn}
            />
          ))}
        </div>
      )}
    </div>
  );
}
