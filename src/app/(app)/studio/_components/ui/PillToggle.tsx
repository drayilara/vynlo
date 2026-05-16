'use client';

interface PillOption {
  label: string;
  value: string;
  sub?: string;
  disabled?: boolean;
}

interface PillToggleProps {
  options: PillOption[];
  value: string;
  onChange: (value: string) => void;
}

export function PillToggle({ options, value, onChange }: PillToggleProps) {
  return (
    <div className="pill-toggle">
      {options.map(opt => (
        <button
          key={opt.value}
          type="button"
          className="pill-toggle__item"
          data-active={value === opt.value}
          data-disabled={opt.disabled || undefined}
          onClick={() => !opt.disabled && onChange(opt.value)}
        >
          {opt.sub && <span className="pill-toggle__sub">{opt.sub}</span>}
          {opt.sub && <span className="pill-toggle__dot">·</span>}
          <span className="pill-toggle__label">{opt.label}</span>
        </button>
      ))}
    </div>
  );
}
