'use client';

import React from 'react';
import { Icon } from '@/app/(app)/studio/_components/ui/Icon';
import { DraggableThumb } from '@/app/(app)/studio/_components/output/DraggableThumb';
import { useUploads } from '@/app/(app)/studio/_lib/use-uploads';
import { useProjects, useProjectItems } from '@/app/(app)/studio/_lib/use-projects';
import capitalize from 'lodash.capitalize';
import type { Asset } from '@/app/(app)/studio/_lib/types';

interface UseAssetPopoverProps {
  onClose: () => void;
  anchorRef: React.RefObject<HTMLButtonElement | null>;
  onSeeAll?: (mode: string | { projectId: string }) => void;
  onUseAssetIn?: (asset: Asset, toolId: string) => void;
}

export function UseAssetPopover({ onClose, anchorRef, onSeeAll, onUseAssetIn }: UseAssetPopoverProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [openProjectId, setOpenProjectId] = React.useState<string | null>(null);
  const [pos, setPos] = React.useState({ top: 0, left: 0 });
  const { uploads } = useUploads();
  const { projects } = useProjects();
  const { items: projectItems } = useProjectItems(openProjectId);

  const openProject = openProjectId ? projects.find(p => p.project_id === openProjectId) : null;

  React.useLayoutEffect(() => {
    const compute = () => {
      const btn = anchorRef?.current;
      if (!btn) return;
      const r = btn.getBoundingClientRect();
      const w = 440;
      const margin = 12;
      const btnCenter = r.left + r.width / 2;
      let left = btnCenter - w / 2;
      left = Math.max(margin, Math.min(left, window.innerWidth - w - margin));
      const top = r.bottom + 8;
      setPos({ top, left });
    };
    compute();
    window.addEventListener('resize', compute);
    window.addEventListener('scroll', compute, true);
    return () => {
      window.removeEventListener('resize', compute);
      window.removeEventListener('scroll', compute, true);
    };
  }, [anchorRef]);

  React.useEffect(() => {
    const h = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node) &&
          !(anchorRef?.current && anchorRef.current.contains(e.target as Node))) {
        onClose();
      }
    };
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    setTimeout(() => document.addEventListener('mousedown', h), 0);
    document.addEventListener('keydown', k);
    return () => {
      document.removeEventListener('mousedown', h);
      document.removeEventListener('keydown', k);
    };
  }, [onClose, anchorRef]);

  return (
    <div
      className="use-asset"
      ref={ref}
      role="dialog"
      aria-label="Use asset"
      style={{ top: pos.top, left: pos.left }}
    >
      <header className="use-asset__head">
        <div className="use-asset__title">
          {openProject ? (
            <>
              <button className="use-asset__back" type="button" onClick={() => setOpenProjectId(null)} aria-label="Back">
                <Icon name="arrow_back" />
              </button>
              <span>Latest in {capitalize(openProject.project_name)}</span>
            </>
          ) : (
            <>
              <Icon name="photo_library" />
              <span>Use an asset</span>
            </>
          )}
        </div>
        {openProject ? (
          <button
            className="use-asset__link"
            type="button"
            onClick={() => { onClose(); onSeeAll?.({ projectId: openProject.project_id }); }}
          >See all <Icon name="arrow_forward" /></button>
        ) : null}
      </header>

      <div className="use-asset__tip">
        <Icon name="lightbulb" />
        <span>Click an asset to use it in a tool &mdash; or drag it onto any attachment slot.</span>
      </div>

      <div className="use-asset__scroll">
        {!openProject && (
          <>
            <section className="use-asset__section">
              <div className="use-asset__section-head">
                <span className="use-asset__section-title">Recent uploads</span>
                <button
                  className="use-asset__link"
                  type="button"
                  onClick={() => { onClose(); onSeeAll?.('uploads'); }}
                >See all <Icon name="arrow_forward" /></button>
              </div>
              <div className="use-asset__strip">
                {uploads.length === 0 && (
                  <span style={{ fontSize: 12, color: 'var(--muted)', padding: '8px 0' }}>No uploads yet</span>
                )}
                {uploads.slice(0, 4).map((u) => (
                  <DraggableThumb
                    key={u.id}
                    asset={{ id: u.id, src: u.public_url, kind: u.type as 'image' | 'video', name: u.filename, origin: 'upload' }}
                    compact
                    onUseAssetIn={onUseAssetIn}
                    onCloseParent={onClose}
                  />
                ))}
              </div>
            </section>

            <section className="use-asset__section">
              <div className="use-asset__section-head">
                <span className="use-asset__section-title">Projects</span>
                <button
                  className="use-asset__link"
                  type="button"
                  onClick={() => { onClose(); onSeeAll?.('projects'); }}
                >See all <Icon name="arrow_forward" /></button>
              </div>
              <div className="use-asset__projects">
                {projects.length === 0 && (
                  <span style={{ fontSize: 12, color: 'var(--muted)', padding: '8px 0' }}>No projects yet</span>
                )}
                {projects.map((p) => (
                  <button
                    key={p.project_id}
                    className="use-asset__project"
                    type="button"
                    onClick={() => setOpenProjectId(p.project_id)}
                  >
                    <div className="use-asset__project-thumbs">
                      {(p.thumbs ?? []).slice(0, 3).map((t, i) => (
                        <img key={i} src={t} alt="" />
                      ))}
                    </div>
                    <div className="use-asset__project-meta">
                      <span className="use-asset__project-name">{capitalize(p.project_name)}</span>
                      <span className="use-asset__project-count">{p.count} assets</span>
                    </div>
                    <Icon name="chevron_right" />
                  </button>
                ))}
              </div>
            </section>
          </>
        )}

        {openProject && (
          <section className="use-asset__section">
            <div className="use-asset__strip use-asset__strip--wrap">
              {projectItems.length === 0 && (
                <span style={{ fontSize: 12, color: 'var(--muted)', padding: '8px 0' }}>No assets in this project</span>
              )}
              {projectItems.slice(0, 6).map((item) => (
                <DraggableThumb
                  key={item.id}
                  asset={{
                    id: item.id,
                    src: item.result_url ?? '',
                    coverSrc: item.cover_url ?? undefined,
                    kind: (item.result_type as 'image' | 'video') || 'image',
                    origin: 'project',
                  }}
                  compact
                  onUseAssetIn={onUseAssetIn}
                  onCloseParent={onClose}
                />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
