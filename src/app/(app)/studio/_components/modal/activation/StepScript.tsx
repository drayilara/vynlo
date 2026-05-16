'use client';

import { Icon } from '../../ui/Icon';

export const INITIAL_SCRIPT = '';

interface StepScriptProps {
  value: string;
  onChange: (script: string) => void;
  loading: boolean;
  onRegenerate: () => void;
}

export function StepScript({ value, onChange, loading, onRegenerate }: StepScriptProps) {
  return (
    <div>
      <div className="activation__label">Step 3 of 4</div>
      <div className="activation__title">Your script</div>
      <div className="activation__subtitle">
        We&apos;ve written one for you. Edit it or generate a new version.
      </div>

      <div className="activation__script-actions">
        <button type="button" className="activation__script-btn" onClick={onRegenerate} disabled={loading}>
          {loading ? <span className="vc-spinner" /> : <Icon name="refresh" />}
          <span>{loading ? 'Generating...' : 'Regenerate'}</span>
        </button>
      </div>

      <textarea
        className="activation__script-box"
        value={value}
        onChange={e => onChange(e.target.value)}
        rows={10}
        disabled={loading}
        placeholder={loading ? 'Generating script...' : ''}
      />

      <div className="activation__script-hint">
        This tells the image model how to composite the actor with your product.
      </div>
    </div>
  );
}
