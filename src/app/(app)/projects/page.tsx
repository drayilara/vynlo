'use client';

import { useState } from 'react';
import { MediaSection } from '@/app/(app)/studio/_components/output/MediaSection';
import { ProjectsView } from '@/app/(app)/studio/_components/output/ProjectsView';

export default function ProjectsPage() {
  const [projectToOpen, setProjectToOpen] = useState<string | null>(null);

  return (
    <MediaSection title="Projects" subtitle="Organize generations and uploads into campaigns.">
      <ProjectsView initialOpenId={projectToOpen} onClear={() => setProjectToOpen(null)} />
    </MediaSection>
  );
}
