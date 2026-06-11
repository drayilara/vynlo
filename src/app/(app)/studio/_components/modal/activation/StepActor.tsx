'use client';

import { useState, useCallback } from 'react';
import capitalize from 'lodash-es/capitalize';
import { Icon } from '../../ui/Icon';
import { ImagePreviewModal } from '../../ui/ImagePreviewModal';

interface ActorOption {
  id: string;
  name: string;
  image_url: string;
  cover_url?: string | null;
  vertical: string;
}

interface StepActorProps {
  actors: ActorOption[];
  value: { id: string; image_url: string; name: string | null } | null;
  onChange: (actor: { id: string; image_url: string; name: string | null }) => void;
  onSeeAll: () => void;
}

export function StepActor({ actors, value, onChange, onSeeAll }: StepActorProps) {
  const [previewIdx, setPreviewIdx] = useState<number | null>(null);

  const previewActor = previewIdx !== null ? actors[previewIdx] : null;

  const goPrev = useCallback(() => {
    setPreviewIdx(i => (i !== null && i > 0 ? i - 1 : i));
  }, []);

  const goNext = useCallback(() => {
    setPreviewIdx(i => (i !== null && i < actors.length - 1 ? i + 1 : i));
  }, [actors.length]);

  const handleSelectFromPreview = useCallback(() => {
    if (!previewActor) return;
    onChange({ id: previewActor.id, image_url: previewActor.image_url, name: previewActor.name });
    setPreviewIdx(null);
  }, [previewActor, onChange]);

  return (
    <div className="activation__actor-step">
      <div className="activation__title">Pick your creator</div>
      <div className="activation__subtitle">Choose the creator who&apos;ll present your product on camera.</div>
      <div className="activation__actor-area">
        <div className="activation__actor-grid">
          {actors.map((actor, i) => {
            const selected = value?.id === actor.id;
            const imgSrc = actor.cover_url || actor.image_url;
            return (
              <div
                key={actor.id}
                className={`activation__actor-card${selected ? ' activation__actor-card--selected' : ''}`}
                style={{ animationDelay: `${Math.min(i, 8) * 45}ms` }}
                onClick={() => onChange({ id: actor.id, image_url: actor.image_url, name: actor.name })}
              >
                <div className="activation__actor-avatar">
                  <img src={imgSrc} alt={actor.name} loading="lazy" />
                  {selected && (
                    <span className="activation__card-check">
                      <Icon name="check" />
                    </span>
                  )}
                  <button
                    type="button"
                    className="activation__actor-expand"
                    onClick={(e) => { e.stopPropagation(); setPreviewIdx(i); }}
                    title="Preview"
                  >
                    <Icon name="open_in_full" />
                  </button>
                </div>
                <div className="activation__actor-name">{capitalize(actor.name)}</div>
              </div>
            );
          })}
        </div>

        <div className="activation__see-all">
          <button type="button" className="activation__see-all-btn" onClick={onSeeAll}>
            See all actors <Icon name="arrow_forward" />
          </button>
        </div>
      </div>

      <ImagePreviewModal
        open={previewIdx !== null}
        onOpenChange={(o) => { if (!o) setPreviewIdx(null); }}
        src={previewActor?.image_url ?? null}
        title={previewActor ? capitalize(previewActor.name) : 'Preview'}
        actions={
          <div className="activation__preview-actions">
            <div className="activation__preview-nav-row">
              <button
                type="button"
                className="actor-preview__zoom-btn"
                onClick={goPrev}
                disabled={previewIdx === 0}
              >
                <Icon name="chevron_left" />
              </button>
              <span className="activation__preview-counter">
                {previewIdx !== null ? previewIdx + 1 : 0} / {actors.length}
              </span>
              <button
                type="button"
                className="actor-preview__zoom-btn"
                onClick={goNext}
                disabled={previewIdx === actors.length - 1}
              >
                <Icon name="chevron_right" />
              </button>
            </div>
            <button
              type="button"
              className="actor-preview__use"
              onClick={handleSelectFromPreview}
            >
              Use this actor
            </button>
          </div>
        }
      />
    </div>
  );
}
