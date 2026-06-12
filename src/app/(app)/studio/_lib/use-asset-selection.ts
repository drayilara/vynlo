'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import type { Asset } from './types';

/**
 * Grid selection state for asset browsers: click/shift-range toggle, isolate-to-selection,
 * bulk-delete confirm flag, Esc to clear and Cmd/Ctrl+A to select all.
 * Mirrors the uploads page / HistoryView selection model.
 */
export function useAssetSelection(assets: Asset[], enabled = true) {
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [isolated, setIsolated] = useState(false);
  const [bulkDeletePending, setBulkDeletePending] = useState(false);
  const lastIdxRef = useRef<number | null>(null);

  const selectMode = enabled && selected.size > 0;
  const effectiveIsolated = isolated && selectMode;
  const visible = effectiveIsolated ? assets.filter(a => selected.has(a.id)) : assets;

  const clear = useCallback(() => {
    setSelected(new Set());
    setIsolated(false);
    setBulkDeletePending(false);
    lastIdxRef.current = null;
  }, []);

  // Reset when the consumer leaves the selectable context (render-adjust, not an effect).
  // The lastIdxRef anchor stays as-is — refs can't be written in render, and a stale
  // anchor is harmless (range-select bounds-checks against the visible list).
  const [prevEnabled, setPrevEnabled] = useState(enabled);
  if (enabled !== prevEnabled) {
    setPrevEnabled(enabled);
    if (!enabled && selected.size > 0) {
      setSelected(new Set());
      setIsolated(false);
      setBulkDeletePending(false);
    }
  }

  const toggle = useCallback((item: Asset, idx: number, e: React.MouseEvent) => {
    setSelected(prev => {
      const next = new Set(prev);
      if (e.shiftKey && lastIdxRef.current != null) {
        const lo = Math.min(lastIdxRef.current, idx);
        const hi = Math.max(lastIdxRef.current, idx);
        for (let i = lo; i <= hi; i++) {
          if (visible[i]) next.add(visible[i].id);
        }
      } else {
        if (next.has(item.id)) next.delete(item.id);
        else next.add(item.id);
      }
      lastIdxRef.current = idx;
      return next;
    });
  }, [visible]);

  useEffect(() => {
    if (!enabled) return;
    const onKey = (e: KeyboardEvent) => {
      const inField = (e.target as HTMLElement)?.closest?.('input, textarea, [contenteditable="true"]');
      if (inField) return;
      if (e.key === 'Escape' && selectMode) { clear(); return; }
      if ((e.metaKey || e.ctrlKey) && e.key === 'a' && assets.length > 0) {
        e.preventDefault();
        setSelected(new Set(assets.map(a => a.id)));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [enabled, selectMode, assets, clear]);

  return {
    selected,
    selectMode,
    isolated: effectiveIsolated,
    visible,
    toggle,
    clear,
    toggleIsolate: useCallback(() => setIsolated(v => !v), []),
    bulkDeletePending,
    setBulkDeletePending,
  };
}
