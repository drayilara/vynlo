'use client';

import { Icon } from './Icon';

interface AudioFileDisplayProps {
  icon?: string;
  name: string;
  isPlaying?: boolean;
  duration?: number;
  onPlayToggle?: () => void;
  onDownload?: () => void;
  onRemove?: () => void;
}

export function AudioFileDisplay({ icon = 'audio_file', name, isPlaying, duration, onPlayToggle, onDownload, onRemove }: AudioFileDisplayProps) {
  const displayTime = duration && duration > 0 ? `${duration.toFixed(1)}s` : null;

  return (
    <div className="audio-file-display">
      {onPlayToggle && (
        <button type="button" onClick={onPlayToggle} className="audio-file-display__play">
          <Icon name={isPlaying ? 'pause' : 'play_arrow'} />
        </button>
      )}
      <Icon name={icon} />
      <span className="audio-file-display__name">{name}</span>
      {displayTime && (
        <>
          <span className="audio-file-display__divider" />
          <span className="audio-file-display__duration">{displayTime}</span>
        </>
      )}
      {onDownload && (
        <button type="button" onClick={onDownload} className="audio-file-display__download">
          <Icon name="download" />
        </button>
      )}
      {onRemove && (
        <button type="button" onClick={onRemove} className="audio-file-display__remove">
          <Icon name="close" />
        </button>
      )}
    </div>
  );
}
