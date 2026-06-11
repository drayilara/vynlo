'use client';

import { useState, useCallback } from 'react';
import { Icon } from '../../ui/Icon';
import { ImagePreviewModal } from '../../ui/ImagePreviewModal';

interface GeneratedImage {
  cover: string;
  result: string;
}

interface StepGenerateProps {
  images: GeneratedImage[];
  value: GeneratedImage | null;
  onChange: (img: GeneratedImage) => void;
  generating: boolean;
  /** Number of jobs still in progress */
  pendingCount: number;
  onRegenerate: () => void;
  productName: string;
  onProductNameChange: (name: string) => void;
}

export function StepGenerate({ images, value, onChange, generating, pendingCount, onRegenerate, productName, onProductNameChange }: StepGenerateProps) {
  const [previewIdx, setPreviewIdx] = useState<number | null>(null);

  const previewSrc = previewIdx !== null ? images[previewIdx]?.cover : null;

  const goPrev = useCallback(() => {
    setPreviewIdx(i => (i !== null && i > 0 ? i - 1 : i));
  }, []);

  const goNext = useCallback(() => {
    setPreviewIdx(i => (i !== null && i < images.length - 1 ? i + 1 : i));
  }, [images.length]);

  const handleSelectFromPreview = useCallback(() => {
    if (previewIdx !== null && images[previewIdx]) {
      onChange(images[previewIdx]);
      setPreviewIdx(null);
    }
  }, [previewIdx, images, onChange]);

  return (
    <div>
      <div key={pendingCount > 0 ? 'gen' : 'pick'} className="activation__title-swap">
        {pendingCount > 0 ? (
          <>
            <div className="activation__title">Creating your ad images...</div>
            <div className="activation__subtitle">
              This usually takes a minute. Hang tight.
            </div>
          </>
        ) : (
          <>
            <div className="activation__title">Pick your favorite and create a video</div>
            <div className="activation__subtitle">
              We generated {images.length} version{images.length !== 1 ? 's' : ''}. Choose the one that feels right.
            </div>
          </>
        )}
      </div>

      <input
        type="text"
        className="activation__product-name"
        value={productName}
        onChange={e => onProductNameChange(e.target.value)}
        placeholder="Product name (optional)"
      />

      <div className="activation__actor-grid" style={images.length + pendingCount > 3 ? { maxHeight: 420, overflowY: 'auto' } : undefined}>
        {/* Completed images — display cover for speed */}
        {images.map((img, i) => {
          const selected = value?.result === img.result;
          return (
            <div
              key={img.result}
              className={`activation__actor-card${selected ? ' activation__actor-card--selected' : ''}`}
              onClick={() => onChange(img)}
            >
              <div className="activation__actor-avatar">
                <img src={img.cover} alt={`Version ${i + 1}`} />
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
                <a
                  className="activation__actor-download"
                  href={img.result}
                  download={`vynlo-ad-${i + 1}.png`}
                  onClick={(e) => e.stopPropagation()}
                  title="Download"
                >
                  <Icon name="download" />
                </a>
              </div>
              <div className="activation__actor-name">Version {i + 1}</div>
            </div>
          );
        })}

        {/* Skeleton cards for pending jobs */}
        {Array.from({ length: pendingCount }, (_, i) => (
          <div key={`pending-${i}`} className="activation__actor-card activation__actor-card--pending">
            <div className="activation__actor-avatar">
              <div className="activation__skeleton" />
            </div>
            <div className="activation__actor-name">Generating...</div>
          </div>
        ))}

        {/* Empty placeholders when nothing has started yet */}
        {images.length === 0 && pendingCount === 0 && (
          [1, 2, 3].map(n => (
            <div key={n} className="activation__actor-card activation__actor-card--pending">
              <div className="activation__actor-avatar">
                <div className="activation__image-placeholder">
                  <Icon name="image" />
                  <span className="activation__image-placeholder-label">Version {n}</span>
                </div>
              </div>
              <div className="activation__actor-name">Version {n}</div>
            </div>
          ))
        )}
      </div>

      <ImagePreviewModal
        open={previewIdx !== null}
        onOpenChange={(o) => { if (!o) setPreviewIdx(null); }}
        src={previewSrc ?? null}
        title={previewIdx !== null ? `Version ${previewIdx + 1}` : 'Preview'}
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
                {previewIdx !== null ? previewIdx + 1 : 0} / {images.length}
              </span>
              <button
                type="button"
                className="actor-preview__zoom-btn"
                onClick={goNext}
                disabled={previewIdx === images.length - 1}
              >
                <Icon name="chevron_right" />
              </button>
            </div>
          </div>
        }
      />
    </div>
  );
}
