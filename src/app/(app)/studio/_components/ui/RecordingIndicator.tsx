'use client';

import { Icon } from './Icon';

interface RecordingIndicatorProps {
  formattedDuration: string;
  maxDuration: number;
  onStop: () => void;
}

export function RecordingIndicator({ formattedDuration, maxDuration, onStop }: RecordingIndicatorProps) {
  return (
    <div className="recording-indicator">
      <div className="recording-indicator__header">
        <div className="recording-indicator__dot" />
        <span>Recording</span>
      </div>

      <div className="recording-indicator__bars">
        {Array.from({ length: 12 }, (_, i) => (
          <div key={i} className="recording-indicator__bar" style={{ animationDelay: `${i * 0.1}s` }} />
        ))}
      </div>

      <div className="recording-indicator__timer">{formattedDuration}</div>
      <p className="recording-indicator__max">Max {maxDuration >= 60 ? `${Math.round(maxDuration / 60)} min` : `${maxDuration}s`}</p>

      <button className="btn-secondary recording-indicator__stop" type="button" onClick={onStop}>
        <Icon name="stop" />
        <span>Stop</span>
      </button>
    </div>
  );
}
