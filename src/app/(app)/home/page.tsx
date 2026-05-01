'use client';

import { useRouter, usePathname } from 'next/navigation';
import { useStudio } from '@/app/(app)/studio/_lib/studio-context';
import { useAuth } from '@/lib/auth/AuthProvider';
import { getWorkspacePrefix } from '@/lib/workspace/utils';
import { HomeView } from '@/app/(app)/studio/_components/home/HomeView';

export default function HomePage() {
  const { setMedia } = useStudio();
  const { user, openAuthModal } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  const prefix = getWorkspacePrefix(pathname);

  const handleMedia = (m: string) => {
    if (!user) { openAuthModal(); return; }
    setMedia(m);
    router.push(`${prefix}/studio`);
  };

  return <HomeView onMedia={handleMedia} />;
}
