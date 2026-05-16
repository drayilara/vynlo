'use client';

import Link from 'next/link';
import { useStudio } from '@/app/(app)/studio/_lib/studio-context';
import { Icon } from '@/app/(app)/studio/_components/ui/Icon';

interface TopBarProps {
  routePrefix?: string;
  section?: string;
  onDrawerOpen?: () => void;
}

export function TopBar({ routePrefix = '', section, onDrawerOpen }: TopBarProps) {
  const { isMobile } = useStudio();

  return (
    <header className="topbar">
      <div className="topbar__left">
        {isMobile && (
          <button
            className="topbar__iconbtn topbar__hamburger"
            type="button"
            aria-label="Open menu"
            onClick={onDrawerOpen}
          >
            <Icon name="menu" />
          </button>
        )}
        <Link href={`${routePrefix}/home`} className="topbar__logo" aria-label="Vynlo home">
          V<span className="y">y</span>nlo
        </Link>
      </div>
      <div className="topbar__right" />
    </header>
  );
}
