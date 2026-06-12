import type { ReactNode } from 'react';

interface FieldGroupProps {
  label: string;
  children: ReactNode;
}

/** Hairline-separated group of secondary fields (e.g. "Settings" below the core inputs). */
export function FieldGroup({ label, children }: FieldGroupProps) {
  return (
    <div className="field-group">
      <div className="field-group__label">{label}</div>
      {children}
    </div>
  );
}
