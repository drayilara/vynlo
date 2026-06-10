'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Icon } from '@/app/(app)/studio/_components/ui/Icon';

interface TrialCountdownBarProps {
  status: 'active' | 'locked';
  expiresAt: string | null;
  credits: number;
  workspaceId: string | null;
}

function calcRemaining(expiresAt: string) {
  const diffMs = new Date(expiresAt).getTime() - Date.now();
  if (diffMs <= 0) return { hours: 0, minutes: 0, expired: true };
  return {
    hours: Math.floor(diffMs / 3_600_000),
    minutes: Math.floor((diffMs % 3_600_000) / 60_000),
    expired: false,
  };
}

export function TrialCountdownBar({ status, expiresAt, credits, workspaceId }: TrialCountdownBarProps) {
  const [remaining, setRemaining] = useState(() => (expiresAt ? calcRemaining(expiresAt) : null));

  useEffect(() => {
    if (status !== 'active' || !expiresAt) return;
    setRemaining(calcRemaining(expiresAt));
    const id = setInterval(() => setRemaining(calcRemaining(expiresAt)), 60_000);
    return () => clearInterval(id);
  }, [expiresAt, status]);

  const href = workspaceId
    ? `/workspace/${workspaceId}/activate`
    : '#';

  if (status === 'locked') {
    return (
      <div className="trial-bar" data-urgent>
        <div className="trial-bar__info">
          <Icon name="lock" size={14} />
          <span className="trial-bar__text">
            Your trial has expired.{credits > 0 && ` Your ${credits} remaining credits are locked until you subscribe.`}
          </span>
        </div>
        <Link href={href} className="trial-bar__subscribe">
          Subscribe
        </Link>
      </div>
    );
  }

  // No clock on this trial — credits are the only limit
  if (!expiresAt || !remaining) {
    return (
      <div className="trial-bar">
        <div className="trial-bar__info">
          <Icon name="toll" size={14} />
          <span className="trial-bar__text">{credits} trial credit{credits === 1 ? '' : 's'} remaining</span>
        </div>
        <Link href={href} className="trial-bar__subscribe">
          Subscribe
        </Link>
      </div>
    );
  }

  const isUrgent = remaining.hours < 2;
  const timeText = remaining.hours >= 1
    ? `${remaining.hours}h ${remaining.minutes}m`
    : `${remaining.minutes}m`;

  return (
    <div className="trial-bar" data-urgent={isUrgent || undefined}>
      <div className="trial-bar__info">
        <Icon name="timer" size={14} />
        <span className="trial-bar__text">{timeText} remaining in trial</span>
      </div>
      <Link href={href} className="trial-bar__subscribe">
        Subscribe
      </Link>
    </div>
  );
}
