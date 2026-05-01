'use client';

import { MediaSection } from '@/app/(app)/studio/_components/output/MediaSection';
import { UploadsView } from '@/app/(app)/studio/_components/output/UploadsView';

export default function UploadsPage() {
  return (
    <MediaSection title="My Uploads" subtitle="Your source files — bring your own images and footage.">
      <UploadsView />
    </MediaSection>
  );
}
