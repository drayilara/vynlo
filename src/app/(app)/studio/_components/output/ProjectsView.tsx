'use client';

import React from 'react';
import capitalize from 'lodash.capitalize';
import { Icon } from '@/app/(app)/studio/_components/ui/Icon';
import { HistoryItem } from '@/app/(app)/studio/_components/output/HistoryItem';
import { useProjects, useProjectItems } from '@/app/(app)/studio/_lib/use-projects';
import { useAssetPipe } from '@/app/(app)/studio/_lib/use-asset-pipe';
import type { Asset } from '@/app/(app)/studio/_lib/types';

interface ProjectsViewProps {
  onOpen?: (item: Asset) => void;
  initialOpenId?: string | null;
  onClear?: () => void;
}

export function ProjectsView({ onOpen, initialOpenId, onClear }: ProjectsViewProps) {
  const [openId, setOpenId] = React.useState<string | null>(initialOpenId || null);
  const { projects, loading: projectsLoading } = useProjects();
  const { projectName, items, loading: itemsLoading } = useProjectItems(openId);
  const pipeAsset = useAssetPipe();

  React.useEffect(() => {
    if (initialOpenId) {
      setOpenId(initialOpenId);
      onClear?.();
    }
  }, [initialOpenId, onClear]);

  if (openId) {
    const assets: Asset[] = items.map(item => ({
      id: item.id,
      src: item.result_url ?? '',
      coverSrc: item.cover_url ?? undefined,
      kind: (item.result_type as 'image' | 'video') || 'image',
      model: item.model_id ?? undefined,
      prompt: item.prompt ?? undefined,
      origin: 'project' as const,
      createdAt: item.job_created_at ?? item.created_at,
    })).filter(a => a.src);

    return (
      <div className="fade-in">
        <div className="project-detail__head">
          <button className="project-detail__back" type="button" onClick={() => setOpenId(null)}>
            <Icon name="arrow_back" />
            <span>All projects</span>
          </button>
          <div className="project-detail__title">
            <span className="project-detail__name">{capitalize(projectName || 'Project')}</span>
            <span className="project-detail__count">{assets.length} assets</span>
          </div>
        </div>
        {itemsLoading && (
          <div style={{ padding: '24px 12px', fontSize: 13, color: 'var(--muted)', textAlign: 'center' }}>Loading…</div>
        )}
        <div className="history">
          {assets.map((it) => <HistoryItem key={it.id} item={it} onOpen={onOpen || (() => {})} onUseAssetIn={pipeAsset} />)}
        </div>
        {!itemsLoading && assets.length === 0 && (
          <div style={{ padding: '24px 12px', fontSize: 13, color: 'var(--muted)', textAlign: 'center' }}>No assets in this project yet</div>
        )}
      </div>
    );
  }

  return (
    <div className="projects fade-in">
      <button className="project-card project-card--new" type="button">
        <Icon name="create_new_folder" />
        <span style={{ fontSize: 13, fontWeight: 600 }}>New project</span>
      </button>
      {projectsLoading && projects.length === 0 && (
        <div style={{ padding: '24px 12px', fontSize: 13, color: 'var(--muted)', textAlign: 'center', gridColumn: '1 / -1' }}>Loading projects…</div>
      )}
      {!projectsLoading && projects.length === 0 && (
        <div style={{ padding: '24px 12px', fontSize: 13, color: 'var(--muted)', textAlign: 'center', gridColumn: '1 / -1' }}>No projects yet. Select assets and use &quot;Add to project&quot; to create one.</div>
      )}
      {projects.map((p) => (
        <button key={p.project_id} className="project-card" type="button" onClick={() => setOpenId(p.project_id)}>
          <div className="project-card__thumbs">
            {(p.thumbs ?? []).slice(0, 3).map((t, i) => (
              <div key={i} className="project-card__thumb"><img src={t} alt="" /></div>
            ))}
            {/* Fill empty thumbnail slots */}
            {Array.from({ length: Math.max(0, 3 - (p.thumbs?.length ?? 0)) }, (_, i) => (
              <div key={`empty-${i}`} className="project-card__thumb" style={{ background: 'var(--surface-low)' }} />
            ))}
          </div>
          <div className="project-card__meta">
            <span className="project-card__name">{capitalize(p.project_name)}</span>
            <span className="project-card__count">{p.count} assets</span>
          </div>
        </button>
      ))}
    </div>
  );
}
