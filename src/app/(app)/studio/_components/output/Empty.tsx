'use client';

import { Icon } from '@/app/(app)/studio/_components/ui/Icon';

interface EmptyProps {
  media: string;
}

export function Empty({ media }: EmptyProps) {
  return (
    <div className="empty fade-in">
      <div className="empty__viz">
        <div className="empty__frame empty__frame--left"><Icon name="image" /></div>
        <div className="empty__frame empty__frame--right"><Icon name="movie" /></div>
        <div className="empty__frame empty__frame--center"><Icon name="auto_awesome" /></div>
      </div>
      <div className="empty__title">Your output lands here</div>
      <div className="empty__sub">
        {media === 'image'
          ? 'Write a prompt or pick an edit tool. Results appear right here — no new page.'
          : 'Write a prompt, pick a source, or upload audio. Results appear right here — no new page.'}
      </div>
    </div>
  );
}
