'use client';

import type { ToolItem } from '@/app/(app)/studio/_lib/types';
import { Icon } from './Icon';

interface ToolGridProps {
  tools: ToolItem[];
  onPick: (id: string) => void;
}

export function ToolGrid({ tools, onPick }: ToolGridProps) {
  return (
    <div className="tool-grid">
      {tools.map(t => (
        <button key={t.id} className="tool-card" onClick={() => onPick(t.id)} type="button">
          {t.badge && <span className="tool-card__badge">{t.badge}</span>}
          <div className="tool-card__icon"><Icon name={t.icon} /></div>
          <div>
            <div className="tool-card__title">{t.heading}</div>
            {t.desc && <div className="tool-card__desc">{t.desc}</div>}
          </div>
        </button>
      ))}
    </div>
  );
}
