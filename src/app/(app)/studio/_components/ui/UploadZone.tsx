'use client';

import { useState, useRef, useCallback, type ReactNode } from 'react';
import type { AssetPayload } from '@/app/(app)/studio/_lib/types';
import {
  getActiveDragKind,
  getActiveDragAsset,
  getAssetDragPayload,
  slotAccepts,
} from '@/app/(app)/studio/_lib/asset-pipe-config';
import { Icon } from './Icon';

interface UploadZoneProps {
  image?: string | null;
  label?: string;
  sub?: ReactNode;
  onClear?: () => void;
  name?: string;
  slotId?: string;
  onAsset?: (payload: AssetPayload) => void;
  contain?: boolean;
}

export function UploadZone({ image, label, sub, onClear, name, slotId, onAsset, contain }: UploadZoneProps) {
  const [dragState, setDragState] = useState<'accept' | 'reject' | null>(null);
  const dragDepthRef = useRef(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const openFilePicker = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !onAsset) return;
    const url = URL.createObjectURL(file);
    onAsset({ id: file.name, src: url, kind: 'image', name: file.name });
    // Reset so same file can be re-selected
    e.target.value = '';
  }, [onAsset]);

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    dragDepthRef.current += 1;
    const kind = getActiveDragKind() || 'image';
    const ok = !slotId || slotAccepts(slotId, kind);
    setDragState(ok ? 'accept' : 'reject');
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    const kind = getActiveDragKind() || 'image';
    const ok = !slotId || slotAccepts(slotId, kind);
    e.dataTransfer.dropEffect = ok ? 'copy' : 'none';
  };

  const handleDragLeave = () => {
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) setDragState(null);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    dragDepthRef.current = 0;
    setDragState(null);
    const payload = getAssetDragPayload(e.dataTransfer) || getActiveDragAsset();
    if (!payload) return;
    const kind = payload.kind || 'image';
    const ok = !slotId || slotAccepts(slotId, kind);
    if (!ok) return;
    onAsset && onAsset(payload);
  };

  const dropProps = {
    onDragEnter: handleDragEnter,
    onDragOver: handleDragOver,
    onDragLeave: handleDragLeave,
    onDrop: handleDrop,
    'data-drop-state': dragState || undefined,
  };

  if (image) {
    return (
      <div className={`upload upload--filled${contain ? ' upload--contain' : ''}`} {...dropProps}>
        <img src={image} alt="" />
        {name && <span className="upload__name">{name}</span>}
        <button className="upload__remove" onClick={onClear} type="button">
          <Icon name="close" />
        </button>
      </div>
    );
  }

  return (
    <button className="upload" type="button" onClick={openFilePicker} {...dropProps}>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/bmp,image/tiff,image/gif"
        style={{ display: 'none' }}
        onChange={handleFileChange}
      />
      <Icon name={dragState === 'reject' ? 'block' : 'upload_file'} />
      <span className="upload__t">
        {dragState === 'accept'
          ? 'Drop to use'
          : dragState === 'reject'
            ? 'Unsupported type'
            : label || 'Drop an image'}
      </span>
      <span className="upload__sub">
        {sub || (
          <>
            PNG, JPG up to 20MB &middot; <span className="upload__link">browse</span> or drag from
            your assets
          </>
        )}
      </span>
    </button>
  );
}
