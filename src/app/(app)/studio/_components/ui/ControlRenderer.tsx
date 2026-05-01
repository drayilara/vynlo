'use client';

import type { Control, ModelOption } from '@/app/(app)/studio/_lib/types';
import { FieldLabel } from './FieldLabel';
import { PillToggle } from './PillToggle';
import { Select } from './Select';
import { ToggleRow } from './ToggleRow';
import { RatioDropdown } from './RatioDropdown';

// Re-export so existing imports from ControlRenderer still work
export { RatioDropdown } from './RatioDropdown';

interface ControlRendererProps {
  name: string;
  control: Control;
  value: string | number | boolean;
  onChange: (value: string | number | boolean) => void;
}

const ICON_MAP: Record<string, string> = {
  aspect_ratio: 'aspect_ratio',
  resolution: 'high_quality',
  output_format: 'image',
  quality: 'tune',
};

function iconForKey(key: string): string {
  return ICON_MAP[key] ?? 'settings';
}

export function ControlRenderer({ name, control, value, onChange }: ControlRendererProps) {
  if (control.type === 'select') {
    const count = control.options.length;
    const isRatio = name.includes('ratio');

    // Aspect ratio always uses the visual dropdown
    if (isRatio) {
      return (
        <div className="field">
          <FieldLabel>{control.label}</FieldLabel>
          <RatioDropdown
            options={control.options}
            value={String(value)}
            onChange={v => onChange(v)}
            grouped
          />
        </div>
      );
    }

    // Pill Toggle: 2–4 options, no metadata
    if (count <= 4) {
      const pills = control.options.map(opt => ({ label: opt.label, value: opt.value, sub: opt.sub }));
      return (
        <div className="field">
          <FieldLabel>{control.label}</FieldLabel>
          <PillToggle
            options={pills}
            value={String(value)}
            onChange={v => onChange(v)}
          />
        </div>
      );
    }

    // Generic dropdown for > 4 non-ratio options
    const opts: ModelOption[] = control.options.map(opt => ({
      id: opt.value,
      name: opt.label,
      sub: '',
    }));
    return (
      <div className="field">
        <FieldLabel>{control.label}</FieldLabel>
        <Select
          icon={iconForKey(name)}
          label={control.label.toUpperCase()}
          options={opts}
          value={String(value)}
          onChange={v => onChange(v)}
        />
      </div>
    );
  }

  // Slider
  if (control.type === 'slider') {
    return (
      <div className="field">
        <FieldLabel hint={String(value)}>{control.label}</FieldLabel>
        <input
          type="range"
          min={control.min}
          max={control.max}
          step={control.step ?? 1}
          value={Number(value)}
          onChange={e => onChange(Number(e.target.value))}
          style={{ width: '100%' }}
        />
      </div>
    );
  }

  // Pattern D — Toggle Switch
  if (control.type === 'toggle') {
    return (
      <div className="field">
        <ToggleRow
          label={control.label}
          description={control.hint}
          value={Boolean(value)}
          onChange={v => onChange(v)}
        />
      </div>
    );
  }

  return null;
}
