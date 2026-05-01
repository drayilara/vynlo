'use client';

import type { ReactNode } from 'react';

interface FieldLabelProps {
  children: ReactNode;
  hint?: ReactNode;
  hintColor?: string;
  required?: boolean;
}

export function FieldLabel({ children, hint, hintColor, required }: FieldLabelProps) {
  return (
    <div className="field__label">
      <span>{children}{required ? <span className="field__required">*</span> : null}</span>
      {hint ? <span className="hint" style={hintColor ? { color: hintColor } : undefined}>{hint}</span> : null}
    </div>
  );
}
