'use client';

import Link from 'next/link';

interface TopBarProps {
  routePrefix?: string;
}

export function TopBar({ routePrefix = '' }: TopBarProps) {
  return (
    <header className="topbar">
      <div className="topbar__left">
        <Link href={`${routePrefix}/home`} className="topbar__logo" aria-label="Vynlo home">
          V<span className="y">y</span>nlo
        </Link>
      </div>
      <div className="topbar__right" />
    </header>
  );
}
