'use client';

import { useRef, useState, useCallback, useEffect, useImperativeHandle, type Ref } from 'react';
import { toast } from 'sonner';
import { Icon } from '../../ui/Icon';
import { CandidateGrid } from '../../ui/CandidateGrid';
import { ImagePreviewModal } from '../../ui/ImagePreviewModal';
import { useStudio } from '@/app/(app)/studio/_lib/studio-context';
import { uploadMedia, resolveUrl, type PageImageCandidate } from '@/app/(app)/studio/_lib/upload-media';
import type { AssetPayload } from '@/app/(app)/studio/_lib/types';

const MAX_SIZE = 35 * 1024 * 1024; // 35 MB
const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp'];

type LinkMode = 'idle' | 'link' | 'resolving' | 'picking';

function parseHttpUrl(text: string): string | null {
  try {
    const url = new URL(text.trim());
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.toString() : null;
  } catch {
    return null;
  }
}

export interface StepUploadHandle {
  /** Leave the candidate-picking view and return to the upload state. */
  exitPicking: () => void;
}

interface StepUploadProps {
  value: AssetPayload | null;
  onChange: (v: AssetPayload | null) => void;
  /** Called when background upload starts; parent stores this to await on Continue */
  onUploadStart: (promise: Promise<string>) => void;
  /** Background upload in flight — shows a shimmer over the preview */
  uploading?: boolean;
  /** Public URL landed — shows a check badge on the preview */
  uploaded?: boolean;
  /** A product page link supplied a title — parent may prefill the product name */
  onProductTitle?: (title: string) => void;
  /** Reports when the candidate-picking view is shown — parent renders a footer Back button */
  onPickingChange?: (picking: boolean) => void;
  ref?: Ref<StepUploadHandle>;
}

export function StepUpload({ value, onChange, onUploadStart, uploading, uploaded, onProductTitle, onPickingChange, ref }: StepUploadProps) {
  const { isMobile } = useStudio();
  const fileRef = useRef<HTMLInputElement>(null);
  const blobUrlRef = useRef<string | null>(null);
  const dragDepthRef = useRef(0);
  const [dragging, setDragging] = useState(false);
  const [mode, setMode] = useState<LinkMode>('idle');
  const [linkValue, setLinkValue] = useState('');
  const [linkError, setLinkError] = useState(false);
  const [candidates, setCandidates] = useState<PageImageCandidate[]>([]);
  const [pageTitle, setPageTitle] = useState<string | null>(null);
  const [zoomCandidate, setZoomCandidate] = useState<PageImageCandidate | null>(null);
  // Ignore late resolutions after the user cleared or restarted the link flow
  const resolveSeqRef = useRef(0);

  // Don't revoke blob URL on unmount — StepUpload unmounts when switching steps,
  // but the blob URL is still needed if the user navigates back.
  // It's revoked on clear or re-drop instead.

  const handleFile = useCallback((file: File) => {
    // Validate MIME type
    if (!ALLOWED_TYPES.has(file.type)) {
      toast.error('Only JPG and PNG are supported');
      return;
    }
    // Validate size
    if (file.size > MAX_SIZE) {
      toast.error('File too large (max 35MB)');
      return;
    }

    if (blobUrlRef.current) URL.revokeObjectURL(blobUrlRef.current);
    const src = URL.createObjectURL(file);
    blobUrlRef.current = src;
    resolveSeqRef.current += 1;
    setMode('idle');
    onChange({ id: file.name, src, kind: 'image', name: file.name });

    // Start background upload immediately
    const promise = uploadMedia(src, file.name, 'image');
    onUploadStart(promise);
  }, [onChange, onUploadStart]);

  const acceptImported = useCallback((img: { url: string; filename: string }) => {
    setMode('idle');
    setCandidates([]);
    setPageTitle(null);
    setLinkValue('');
    onChange({ id: img.filename, src: img.url, kind: 'image', name: img.filename });
    // Already stored server-side — the public URL is final, no background upload needed
    onUploadStart(Promise.resolve(img.url));
  }, [onChange, onUploadStart]);

  const resolveLink = useCallback(async (url: string, fromPicker = false) => {
    const seq = ++resolveSeqRef.current;
    setMode('resolving');
    try {
      const result = await resolveUrl(url, { maxBytes: MAX_SIZE, allowedMime: ALLOWED_MIME });
      if (seq !== resolveSeqRef.current) return;

      if (result.kind === 'image') {
        acceptImported(result);
        return;
      }

      if (result.title && onProductTitle) onProductTitle(result.title);

      if (result.images.length === 1 || (fromPicker && result.images.length > 0)) {
        const second = await resolveUrl(result.images[0].url, { maxBytes: MAX_SIZE, allowedMime: ALLOWED_MIME });
        if (seq !== resolveSeqRef.current) return;
        if (second.kind !== 'image') throw new Error('No image found at that link');
        acceptImported(second);
        return;
      }

      setCandidates(result.images);
      setPageTitle(result.title || null);
      setMode('picking');
    } catch (err) {
      if (seq !== resolveSeqRef.current) return;
      toast.error(err instanceof Error ? err.message : 'Failed to fetch that link');
      setMode(fromPicker ? 'picking' : 'idle');
    }
  }, [acceptImported, onProductTitle]);

  const submitLink = useCallback(() => {
    const parsed = parseHttpUrl(linkValue);
    if (!parsed) {
      setLinkError(true);
      return;
    }
    setLinkError(false);
    setLinkValue('');
    resolveLink(parsed);
  }, [linkValue, resolveLink]);

  useEffect(() => {
    if (value || mode === 'resolving' || mode === 'picking') return;
    const handler = (e: ClipboardEvent) => {
      if (e.defaultPrevented) return;
      const item = Array.from(e.clipboardData?.items || [])
        .find(i => i.type.startsWith('image/'));
      if (item) {
        e.preventDefault();
        const file = item.getAsFile();
        if (file) handleFile(file);
        return;
      }
      if ((e.target as HTMLElement)?.closest?.('input, textarea, [contenteditable="true"]')) return;
      const url = parseHttpUrl(e.clipboardData?.getData('text/plain') || '');
      if (!url) return;
      e.preventDefault();
      resolveLink(url);
    };
    document.addEventListener('paste', handler);
    return () => document.removeEventListener('paste', handler);
  }, [value, mode, handleFile, resolveLink]);

  const handleDragEnter = useCallback((e: React.DragEvent) => {
    if (value) return;
    e.preventDefault();
    dragDepthRef.current += 1;
    setDragging(true);
  }, [value]);

  const handleDragLeave = useCallback(() => {
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) setDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    dragDepthRef.current = 0;
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) handleFile(file);
  }, [handleFile]);

  const handleClear = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
      blobUrlRef.current = null;
    }
    resolveSeqRef.current += 1;
    setMode('idle');
    setCandidates([]);
    setPageTitle(null);
    onChange(null);
  }, [onChange]);

  const exitPicking = useCallback(() => {
    resolveSeqRef.current += 1;
    setCandidates([]);
    setPageTitle(null);
    setZoomCandidate(null);
    setMode('idle');
  }, []);

  useImperativeHandle(ref, () => ({ exitPicking }), [exitPicking]);

  useEffect(() => {
    onPickingChange?.(mode === 'picking');
    return () => onPickingChange?.(false);
  }, [mode, onPickingChange]);

  if (!value && mode === 'picking') {
    return (
      <div>
        <div className="activation__title">Pick your product photo</div>
        <div className="activation__subtitle">
          {pageTitle ? <>We found these on &ldquo;{pageTitle}&rdquo;.</> : 'We found these images on that page.'}
        </div>
        <CandidateGrid
          candidates={candidates}
          onSelect={(url) => resolveLink(url, true)}
          onZoom={setZoomCandidate}
        />
        <ImagePreviewModal
          open={!!zoomCandidate}
          onOpenChange={(o) => { if (!o) setZoomCandidate(null); }}
          src={zoomCandidate?.url ?? null}
          title="Product photo"
          actions={
            <>
              <button type="button" className="actor-preview__back" onClick={() => setZoomCandidate(null)}>
                Back
              </button>
              <button
                type="button"
                className="actor-preview__use"
                onClick={() => {
                  if (zoomCandidate) resolveLink(zoomCandidate.url, true);
                  setZoomCandidate(null);
                }}
              >
                Use this image
              </button>
            </>
          }
        />
      </div>
    );
  }

  return (
    <div>
      <div className="activation__title">Drop your product</div>
      <div className="activation__subtitle">Upload a clear photo of the product you want to advertise.</div>
      <div
        className={`activation__drop-zone${value ? ' activation__drop-zone--filled' : ''}${dragging && !value ? ' activation__drop-zone--drag' : ''}`}
        onClick={() => !value && mode !== 'resolving' && fileRef.current?.click()}
        onDragEnter={handleDragEnter}
        onDragOver={e => e.preventDefault()}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        {value ? (
          <>
            <span className="activation__drop-preview-wrap">
              <img className="activation__drop-preview" src={value.src} alt={value.name || 'Product'} />
              {uploading && <span className="activation__upload-shimmer" />}
              {uploaded && !uploading && (
                <span className="activation__upload-check">
                  <Icon name="check" />
                </span>
              )}
            </span>
            <button type="button" className="activation__drop-clear" onClick={handleClear}>
              <Icon name="close" />
            </button>
          </>
        ) : mode === 'resolving' ? (
          <>
            <div className="activation__upload-icon">
              <span className="vc-spinner" />
            </div>
            <div className="activation__drop-text">Fetching your product...</div>
          </>
        ) : (
          <>
            <div className="activation__upload-icon">
              <Icon name="cloud_upload" />
            </div>
            <div className="activation__drop-text">
              {dragging
                ? 'Drop to upload'
                : isMobile
                  ? 'Tap to upload your product'
                  : <>Drag &amp; drop or <span className="upload__link">browse</span></>}
            </div>
            {!dragging && (
              <div className="activation__drop-hint">PNG &middot; JPG &middot; WebP &middot; up to 35MB</div>
            )}
            {!dragging && (
              <div
                className="activation__drop-hint upload__link"
                onClick={(e) => {
                  e.stopPropagation();
                  if (mode === 'link') { setMode('idle'); setLinkValue(''); setLinkError(false); }
                  else { setMode('link'); setLinkError(false); }
                }}
              >
                {mode === 'link' ? 'cancel' : 'or paste a product link'}
              </div>
            )}
          </>
        )}
      </div>

      {!value && mode === 'link' && (
        <div
          className="upload__url-row"
          onKeyDown={(e) => {
            if (e.key === 'Escape') { e.stopPropagation(); setMode('idle'); setLinkValue(''); setLinkError(false); }
          }}
        >
          <input
            className="upload__url-input"
            type="url"
            value={linkValue}
            placeholder="Paste an image or product link"
            autoFocus
            data-invalid={linkError || undefined}
            onChange={(e) => { setLinkValue(e.target.value); setLinkError(false); }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') { e.preventDefault(); submitLink(); }
            }}
          />
          <button type="button" className="upload__url-add" onClick={submitLink}>
            Add
          </button>
          {linkError && <span className="upload__url-error">Enter a valid http(s) link</span>}
        </div>
      )}

      <input
        ref={fileRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        style={{ display: 'none' }}
        onChange={handleFileInput}
      />
    </div>
  );
}
