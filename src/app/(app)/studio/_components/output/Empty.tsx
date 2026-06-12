'use client';

import { Icon } from '../ui/Icon';

const COPY = {
  image: {
    title: 'Create your first image',
    steps: [
      { title: 'Add a product or reference photo', sub: 'Plain backgrounds work best.' },
      { title: 'Describe your scene', sub: 'Lighting, mood, and where the product sits.' },
      { title: 'Hit Generate', sub: 'Your shots stream in here in seconds.' },
    ],
  },
  video: {
    title: 'Create your first Ad',
    steps: [
      { title: 'Start from images or an avatar', sub: 'Or go pure prompt — frames are optional.' },
      { title: 'Describe the motion', sub: 'Camera, pacing, and energy.' },
      { title: 'Hit Generate', sub: 'Your clips stream in here.' },
    ],
  },
} as const;

interface EmptyProps {
  media?: string;
}

export function Empty({ media }: EmptyProps) {
  const copy = media === 'video' ? COPY.video : COPY.image;
  const isVideo = media === 'video';

  return (
    <div className="empty fade-in">
      <div className="empty__preview" aria-hidden="true">
        <span className="empty__card" />
        <span className="empty__card empty__card--tall">
          {isVideo && (
            <span className="empty__card-play">
              <Icon name="play_arrow" size={16} />
            </span>
          )}
        </span>
        <span className="empty__card" />
      </div>
      <span className="empty__badge">
        <span className="empty__dot" />
        Your results land here
      </span>
      <h2 className="empty__title">{copy.title}</h2>
      <ol className="empty__steps">
        {copy.steps.map((s, i) => (
          <li key={i} className="empty__step">
            <span className="empty__step-num">{i + 1}</span>
            <div>
              <div className="empty__step-title">{s.title}</div>
              <div className="empty__step-desc">{s.sub}</div>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
