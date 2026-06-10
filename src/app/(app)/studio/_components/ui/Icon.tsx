'use client';

import { IoVideocam } from 'react-icons/io5';
import { GiTwoCoins } from 'react-icons/gi';
import type { ComponentType } from 'react';

const REACT_ICON_OVERRIDES: Record<string, ComponentType<{ size?: number | string }>> = {
  movie: IoVideocam,
  videocam: IoVideocam,
  credits: GiTwoCoins,
};

interface IconProps {
  name: string;
  filled?: boolean;
  size?: number | string;
  style?: React.CSSProperties;
  className?: string;
}

export function Icon({ name, filled, size, style, className }: IconProps) {
  const Override = REACT_ICON_OVERRIDES[name];
  if (Override) {
    return (
      <span
        className={`material-symbols-outlined${className ? ' ' + className : ''}`}
        style={{ fontSize: size, ...style, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
      >
        <Override size="1em" />
      </span>
    );
  }

  return (
    <span
      className={`material-symbols-outlined${filled ? ' filled' : ''}${className ? ' ' + className : ''}`}
      style={{ fontSize: size, ...style }}
    >
      {name}
    </span>
  );
}
