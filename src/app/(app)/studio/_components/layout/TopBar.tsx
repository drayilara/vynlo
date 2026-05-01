'use client';

import Link from 'next/link';
import { Icon } from '@/app/(app)/studio/_components/ui/Icon';

interface TopBarProps {
  routePrefix?: string;
  onBuyCredits?: () => void;
  showBuyCredits?: boolean;
}

export function TopBar({ routePrefix = '', onBuyCredits, showBuyCredits }: TopBarProps) {
  return (
    <header className="topbar">
      <div className="topbar__left">
        <Link href={`${routePrefix}/home`} className="topbar__logo" aria-label="Vynlo home">
          V<span className="y">y</span>nlo
        </Link>
      </div>
      <div className="topbar__right">
        {showBuyCredits && (
          <button className="topbar__buy-credits" type="button" onClick={onBuyCredits}>
            <Icon name="add_circle" /> Buy Credits
          </button>
        )}
      </div>
    </header>
  );
}
