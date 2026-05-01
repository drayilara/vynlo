'use client';

interface IconProps {
  name: string;
  filled?: boolean;
  size?: number | string;
  style?: React.CSSProperties;
  className?: string;
}

export function Icon({ name, filled, size, style, className }: IconProps) {
  return (
    <span
      className={`material-symbols-outlined${filled ? ' filled' : ''}${className ? ' ' + className : ''}`}
      style={{ fontSize: size, ...style }}
    >
      {name}
    </span>
  );
}
