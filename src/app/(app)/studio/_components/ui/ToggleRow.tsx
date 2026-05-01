'use client';

interface ToggleRowProps {
  label: string;
  description?: string;
  value: boolean;
  onChange: (value: boolean) => void;
}

export function ToggleRow({ label, description, value, onChange }: ToggleRowProps) {
  return (
    <div className="toggle-row">
      <div className="toggle-row__text">
        <span className="toggle-row__label">{label}</span>
        {description && <span className="toggle-row__desc">{description}</span>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={value}
        className="toggle-row__switch"
        data-on={value}
        onClick={() => onChange(!value)}
      >
        <span className="toggle-row__thumb" />
      </button>
    </div>
  );
}
