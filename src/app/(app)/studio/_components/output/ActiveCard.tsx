'use client';

import { Icon } from '@/app/(app)/studio/_components/ui/Icon';
import { getDisplaySrc, downloadAsset } from '@/app/(app)/studio/_lib/asset-utils';
import type { OutputState, Asset } from '@/app/(app)/studio/_lib/types';

interface ActiveCardProps {
  media: string;
  state: OutputState;
  onSave?: () => void;
  onRedo?: () => void;
  onOpen?: (item: Asset) => void;
}

export function ActiveCard({ media, state, onSave, onRedo, onOpen }: ActiveCardProps) {
  if (state.status === 'empty') return null;
  const isGen = state.status === 'generating';
  const r = state.result;
  const clickable = !!r;

  return (
    <div className="active-card fade-in" data-generating={isGen}>
      <div
        className="active-card__asset"
        onClick={clickable ? () => onOpen?.({
          id: 'latest',
          src: r!.src,
          coverSrc: r!.coverSrc,
          kind: media as 'image' | 'video',
          model: r!.model,
          ratio: r!.ratio,
          duration: r!.duration,
          prompt: state.prompt,
        }) : undefined}
        style={{ cursor: clickable ? 'pointer' : 'default' }}
      >
        {r ? (
          media === 'video'
            ? <video src={r.src} muted loop playsInline autoPlay />
            : <img src={getDisplaySrc(r)} alt="" />
        ) : (
          <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--muted-4)' }}>
            <Icon name={media === 'image' ? 'image' : 'movie'} style={{ fontSize: 36 }} />
          </div>
        )}
        {r && (
          <div className="active-card__expand" aria-hidden="true"><Icon name="open_in_full" /></div>
        )}
      </div>
      <div className="active-card__body">
        <div className="active-card__meta">
          {isGen ? (
            <span className="pill"><span className="dot" /> Generating</span>
          ) : (
            <span className="pill" style={{ background: 'rgba(var(--primary-500-rgb), 0.04)' }}>Just now</span>
          )}
          {r && <><span>{r.model}</span><span>&middot;</span><span>{r.ratio}</span></>}
        </div>
        <div className="active-card__title">
          {isGen ? (state.label || 'Rendering your creative\u2026') : 'Latest render'}
        </div>
        <div className="active-card__prompt">
          {state.prompt || 'A model holds the supplement bottle in soft natural light, shallow depth of field, magazine quality.'}
        </div>
        {isGen ? (
          <div className="active-card__prog">
            <div className="active-card__prog-fill" style={{ width: state.progress + '%' }} />
          </div>
        ) : (
          <div className="active-card__actions">
            <button type="button" className="primary" onClick={onSave}>
              <Icon name="folder_special" /> Save to project
            </button>
            <button type="button" onClick={() => r && downloadAsset({ src: r.src, kind: media, id: 'latest' })}><Icon name="download" /> Download</button>
            <button type="button" onClick={onRedo}><Icon name="refresh" /> Redo</button>
            <button type="button"><Icon name="ios_share" /> Share</button>
          </div>
        )}
      </div>
    </div>
  );
}
