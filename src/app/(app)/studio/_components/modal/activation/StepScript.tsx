'use client';

import { Icon } from '../../ui/Icon';

export const INITIAL_SCRIPT = '';

interface StepScriptProps {
  value: string;
  onChange: (script: string) => void;
  loading: boolean;
  onRegenerate: () => void;
  /** Bumped when a fresh script lands — fades the new text in */
  scriptVersion?: number;
}

export function StepScript({ value, onChange, loading, onRegenerate, scriptVersion = 0 }: StepScriptProps) {
  return (
    <div>
      <div className="activation__title">Your script</div>
      <div className="activation__subtitle">
        We&apos;ve written one for you. Edit it or generate a new version.
      </div>

      <div className="activation__script-actions">
        <button
          type="button"
          className={`activation__script-btn${loading ? ' activation__script-btn--loading' : ''}`}
          onClick={onRegenerate}
          disabled={loading}
        >
          <Icon name="refresh" />
          <span>{loading ? 'Generating...' : 'Regenerate'}</span>
        </button>
      </div>

      <div key={scriptVersion} className="activation__script-fade">
        <textarea
          className="activation__script-box"
          value={value}
          onChange={e => onChange(e.target.value)}
          rows={10}
          disabled={loading}
          placeholder={loading ? 'Generating script...' : ''}
        />
      </div>

      <div className="activation__script-hint">
        This tells the image model how to composite the actor with your product.
      </div>
    </div>
  );
}
