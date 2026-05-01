'use client';

import React from 'react';
import { createPortal } from 'react-dom';
import { Icon } from '@/app/(app)/studio/_components/ui/Icon';
import { setAssetDragPayload, setActiveDrag, clearActiveDrag, USE_IN_TOOL_ROUTES, getUseInOptions } from '@/app/(app)/studio/_lib/asset-pipe-config';
import type { Asset } from '@/app/(app)/studio/_lib/types';

/* ---- ThumbPipeTray ---- */
interface ThumbPipeTrayProps {
  asset: Asset;
  anchorRef: React.RefObject<HTMLDivElement | null>;
  onPick: (toolId: string) => void;
  onClose: () => void;
}

function ThumbPipeTray({ asset, anchorRef, onPick, onClose }: ThumbPipeTrayProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [pos, setPos] = React.useState<{ top: number; left: number; arrowX: number; ready: boolean }>({ top: 0, left: 0, arrowX: 20, ready: false });

  React.useLayoutEffect(() => {
    const btn = anchorRef?.current;
    const tray = ref.current;
    if (!btn || !tray) return;
    const r = btn.getBoundingClientRect();
    const w = tray.offsetWidth;
    const margin = 12;
    const centerX = r.left + r.width / 2;
    let left = centerX - w / 2;
    left = Math.max(margin, Math.min(left, window.innerWidth - w - margin));
    const top = r.bottom + 8;
    const arrowX = Math.max(14, Math.min(w - 14, centerX - left));
    setPos({ top, left, arrowX, ready: true });
  }, [anchorRef, asset.kind]);

  React.useEffect(() => {
    const h = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node) &&
          !(anchorRef?.current && anchorRef.current.contains(e.target as Node))) {
        onClose();
      }
    };
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    setTimeout(() => document.addEventListener('mousedown', h), 0);
    document.addEventListener('keydown', k);
    return () => {
      document.removeEventListener('mousedown', h);
      document.removeEventListener('keydown', k);
    };
  }, [onClose, anchorRef]);

  const options = getUseInOptions(asset.kind);

  return (
    <div
      ref={ref}
      className="pipe-tray"
      role="menu"
      aria-label="Use asset in"
      style={{ top: pos.top, left: pos.left, visibility: pos.ready ? 'visible' : 'hidden' }}
      onMouseDown={(e) => e.stopPropagation()}
    >
      <div className="pipe-tray__arrow" style={{ left: pos.arrowX }} />
      <div className="pipe-tray__label">Use in</div>
      <div className="pipe-tray__row">
        {options.map((toolId) => {
          const route = USE_IN_TOOL_ROUTES[toolId];
          return (
            <button
              key={toolId}
              type="button"
              className="pipe-tray__btn"
              onClick={(e) => { e.stopPropagation(); onPick(toolId); }}
              title={route.label}
            >
              <span className="pipe-tray__ico"><Icon name={route.icon} /></span>
              <span className="pipe-tray__txt">{route.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ---- DraggableThumb ---- */
interface DraggableThumbProps {
  asset: Asset;
  compact?: boolean;
  onUseAssetIn?: (asset: Asset, toolId: string) => void;
  onCloseParent?: () => void;
}

export function DraggableThumb({ asset, compact, onUseAssetIn, onCloseParent }: DraggableThumbProps) {
  const btnRef = React.useRef<HTMLDivElement>(null);
  const [trayOpen, setTrayOpen] = React.useState(false);

  return (
    <>
      <div
        ref={btnRef}
        className={'use-asset__thumb' + (compact ? ' use-asset__thumb--compact' : '') + (trayOpen ? ' use-asset__thumb--active' : '')}
        draggable
        tabIndex={0}
        role="button"
        title={asset.name || 'Click to use \u00B7 or drag to a source slot'}
        onClick={(e) => { e.stopPropagation(); setTrayOpen(v => !v); }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setTrayOpen(v => !v); }
        }}
        onDragStart={(e) => {
          setTrayOpen(false);
          setAssetDragPayload(e.dataTransfer, asset);
          setActiveDrag(asset);
          document.body.setAttribute('data-dragging-asset', asset.kind || 'image');
        }}
        onDragEnd={() => {
          clearActiveDrag();
          document.body.removeAttribute('data-dragging-asset');
        }}
      >
        {asset.kind === 'video'
          ? <video src={asset.src} muted loop playsInline />
          : <img src={asset.src} alt="" />
        }
        {asset.kind === 'video' && (
          <span className="use-asset__vid-dot"><Icon name="play_arrow" filled /></span>
        )}
      </div>
      {trayOpen && createPortal(
        <ThumbPipeTray
          asset={asset}
          anchorRef={btnRef}
          onClose={() => setTrayOpen(false)}
          onPick={(toolId) => {
            onUseAssetIn?.(asset, toolId);
            setTrayOpen(false);
            onCloseParent?.();
          }}
        />,
        document.body
      )}
    </>
  );
}
