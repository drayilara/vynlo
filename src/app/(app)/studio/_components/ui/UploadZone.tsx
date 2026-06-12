'use client';

import { useState, useRef, useCallback, useEffect, type ReactNode } from 'react';
import type { AssetPayload } from '@/app/(app)/studio/_lib/types';
import {
  getActiveDragKind,
  getActiveDragAsset,
  getAssetDragPayload,
  slotAccepts,
} from '@/app/(app)/studio/_lib/asset-pipe-config';
import { Icon } from './Icon';
import { ImagePreviewModal } from './ImagePreviewModal';

interface UploadZoneProps {
  image?: string | null;
  label?: string;
  sub?: ReactNode;
  onClear?: () => void;
  name?: string;
  slotId?: string;
  onAsset?: (payload: AssetPayload) => void;
  contain?: boolean;
  onBrowseActors?: () => void;
  uploadFirst?: boolean;
  /** Reject local files larger than this many bytes (e.g. a model's input cap). */
  maxSizeBytes?: number;
  /** Called when a local file is rejected for exceeding maxSizeBytes. Parent shows the message. */
  onReject?: (file: { sizeBytes: number; name: string }) => void;
  /** Enables the paste-a-link affordance; parent resolves/ingests the URL. */
  onUrl?: (url: string) => void;
  /** Parent-driven loading state while a pasted link is being fetched. */
  urlResolving?: boolean;
}

function parseHttpUrl(text: string): string | null {
  try {
    const url = new URL(text.trim());
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.toString() : null;
  } catch {
    return null;
  }
}

export function UploadZone({ image, label, sub, onClear, name, slotId, onAsset, contain, onBrowseActors, uploadFirst, maxSizeBytes, onReject, onUrl, urlResolving }: UploadZoneProps) {
  const [dragState, setDragState] = useState<'accept' | 'reject' | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [urlOpen, setUrlOpen] = useState(false);
  const [urlValue, setUrlValue] = useState('');
  const [urlError, setUrlError] = useState(false);
  const dragDepthRef = useRef(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const submitUrl = useCallback(() => {
    if (!onUrl || urlResolving) return;
    const parsed = parseHttpUrl(urlValue);
    if (!parsed) {
      setUrlError(true);
      return;
    }
    setUrlError(false);
    setUrlOpen(false);
    setUrlValue('');
    onUrl(parsed);
  }, [onUrl, urlResolving, urlValue]);

  const closeUrlRow = useCallback(() => {
    setUrlOpen(false);
    setUrlValue('');
    setUrlError(false);
  }, []);

  const openFilePicker = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  // Validate a locally-selected file against the size cap, then emit or reject.
  const acceptFile = useCallback((file: File, fallbackName: string) => {
    if (!onAsset) return;
    if (maxSizeBytes && file.size > maxSizeBytes) {
      onReject?.({ sizeBytes: file.size, name: file.name || fallbackName });
      return;
    }
    const url = URL.createObjectURL(file);
    onAsset({ id: file.name || fallbackName, src: url, kind: 'image', name: file.name || fallbackName, sizeBytes: file.size });
  }, [onAsset, maxSizeBytes, onReject]);

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) acceptFile(file, file.name);
    // Reset so same file can be re-selected
    e.target.value = '';
  }, [acceptFile]);

  useEffect(() => {
    if (image || (!onAsset && !onUrl)) return;
    const handler = (e: ClipboardEvent) => {
      if (e.defaultPrevented) return;
      // Clipboard images take priority over URL text
      const item = Array.from(e.clipboardData?.items || [])
        .find(i => i.type.startsWith('image/'));
      if (item && onAsset) {
        e.preventDefault();
        const file = item.getAsFile();
        if (file) acceptFile(file, 'Pasted image');
        return;
      }
      if (!onUrl) return;
      // Don't hijack pastes aimed at text fields
      if ((e.target as HTMLElement)?.closest?.('input, textarea, [contenteditable="true"]')) return;
      const url = parseHttpUrl(e.clipboardData?.getData('text/plain') || '');
      if (!url) return;
      e.preventDefault();
      onUrl(url);
    };
    document.addEventListener('paste', handler);
    return () => document.removeEventListener('paste', handler);
  }, [image, onAsset, onUrl, acceptFile]);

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

    // Vynlo asset drag (from results/uploads panel)
    const payload = getAssetDragPayload(e.dataTransfer) || getActiveDragAsset();
    if (payload) {
      const kind = payload.kind || 'image';
      const ok = !slotId || slotAccepts(slotId, kind);
      if (ok && onAsset) onAsset(payload);
      return;
    }

    // Native file drop (from OS file explorer)
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      acceptFile(file, file.name);
    }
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
      <>
        <div className={`upload upload--filled${contain ? ' upload--contain' : ''}`} {...dropProps}>
          <img src={image} alt={name || 'Uploaded image'} onClick={() => setPreviewOpen(true)} style={{ cursor: 'pointer' }} />
          {name && <span className="upload__name">{name}</span>}
          <button className="upload__remove" onClick={onClear} type="button" aria-label="Remove image">
            <Icon name="close" />
          </button>
        </div>
        <ImagePreviewModal
          open={previewOpen}
          onOpenChange={setPreviewOpen}
          src={image}
          title={name || 'Preview'}
        />
      </>
    );
  }

  const uploadBtn = (
    <button className="upload" type="button" onClick={openFilePicker} disabled={urlResolving} {...dropProps}>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/bmp,image/tiff,image/gif"
        style={{ display: 'none' }}
        onChange={handleFileChange}
      />
      {urlResolving ? <span className="vc-spinner" /> : <Icon name={dragState === 'reject' ? 'block' : 'upload_file'} />}
      <span className="upload__t">
        {urlResolving
          ? 'Fetching link...'
          : dragState === 'accept'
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
      {onUrl && !urlResolving && (
        <span
          className="upload__sub upload__link"
          onClick={(e) => {
            e.stopPropagation();
            if (urlOpen) closeUrlRow();
            else { setUrlOpen(true); setUrlError(false); }
          }}
        >
          {urlOpen ? 'cancel' : 'or paste a link'}
        </span>
      )}
    </button>
  );

  const urlRow = onUrl && urlOpen && !urlResolving ? (
    <div
      className="upload__url-row"
      onKeyDown={(e) => {
        if (e.key === 'Escape') { e.stopPropagation(); closeUrlRow(); }
      }}
    >
      <input
        className="upload__url-input"
        type="url"
        value={urlValue}
        placeholder="Paste an image or product link"
        autoFocus
        data-invalid={urlError || undefined}
        onChange={(e) => { setUrlValue(e.target.value); setUrlError(false); }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') { e.preventDefault(); submitUrl(); }
        }}
      />
      <button type="button" className="upload__url-add" onClick={submitUrl}>
        Add
      </button>
      {urlError && <span className="upload__url-error">Enter a valid http(s) link</span>}
    </div>
  ) : null;

  if (!onBrowseActors) {
    return <div className="upload-wrap">{uploadBtn}{urlRow}</div>;
  }

  const actorsBtn = (
    <button type="button" className="upload__actors-btn" onClick={onBrowseActors}>
      <Icon name="person" /> Browse actors
    </button>
  );

  return (
    <div className="upload-wrap upload-wrap--split">
      {uploadFirst ? (
        <>{uploadBtn}{urlRow}<div className="upload__divider"><span>or</span></div>{actorsBtn}</>
      ) : (
        <>{actorsBtn}<div className="upload__divider"><span>or</span></div>{uploadBtn}{urlRow}</>
      )}
    </div>
  );
}
