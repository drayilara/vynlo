'use client';

import type { PageImageCandidate } from '@/app/(app)/studio/_lib/upload-media';
import { Icon } from './Icon';

interface CandidateGridProps {
  candidates: PageImageCandidate[];
  onSelect: (url: string) => void;
  /** When provided, the matching tile renders a selected ring. */
  selectedUrl?: string | null;
  /** When provided, tiles render a zoom overlay button. */
  onZoom?: (candidate: PageImageCandidate) => void;
}

export function CandidateGrid({ candidates, onSelect, selectedUrl, onZoom }: CandidateGridProps) {
  return (
    <div className="candidate-grid">
      {candidates.map((c) => (
        <div
          key={c.url}
          role="button"
          tabIndex={0}
          className={`candidate-grid__tile${selectedUrl === c.url ? ' candidate-grid__tile--selected' : ''}`}
          onClick={() => onSelect(c.url)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onSelect(c.url);
            }
          }}
        >
          <img
            src={c.url}
            alt={c.alt || 'Product photo'}
            onError={(e) => { (e.currentTarget.parentElement as HTMLElement).style.display = 'none'; }}
          />
          {onZoom && (
            <button
              type="button"
              className="candidate-grid__zoom"
              title="Preview"
              onClick={(e) => { e.stopPropagation(); onZoom(c); }}
            >
              <Icon name="open_in_full" size={16} />
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
