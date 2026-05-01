'use client';

import { Icon } from './Icon';

interface RecordButtonProps {
  maxDuration: number;
  onStart: () => void;
  error?: string | null;
  hasPermission?: boolean | null;
}

export function RecordButton({ maxDuration, onStart, error, hasPermission }: RecordButtonProps) {
  return (
    <div className="record-button">
      <button className="record-button__mic" type="button" onClick={onStart}>
        <Icon name="mic" />
      </button>
      <p className="record-button__hint">Tap to record (max {maxDuration >= 60 ? `${Math.round(maxDuration / 60)} min` : `${maxDuration}s`})</p>
      {error && <p className="record-button__error">{error}</p>}
      {hasPermission === false && (
        <p className="record-button__warn">Please allow microphone access to record</p>
      )}
    </div>
  );
}
