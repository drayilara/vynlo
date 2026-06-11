'use client';

import { useRef, useState, useCallback, useEffect } from 'react';
import { toast } from 'sonner';
import { Icon } from '../../ui/Icon';
import { useStudio } from '@/app/(app)/studio/_lib/studio-context';
import { uploadMedia } from '@/app/(app)/studio/_lib/upload-media';
import type { AssetPayload } from '@/app/(app)/studio/_lib/types';

const MAX_SIZE = 35 * 1024 * 1024; // 35 MB
const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

interface StepUploadProps {
  value: AssetPayload | null;
  onChange: (v: AssetPayload | null) => void;
  /** Called when background upload starts; parent stores this to await on Continue */
  onUploadStart: (promise: Promise<string>) => void;
  /** Background upload in flight — shows a shimmer over the preview */
  uploading?: boolean;
  /** Public URL landed — shows a check badge on the preview */
  uploaded?: boolean;
}

export function StepUpload({ value, onChange, onUploadStart, uploading, uploaded }: StepUploadProps) {
  const { isMobile } = useStudio();
  const fileRef = useRef<HTMLInputElement>(null);
  const blobUrlRef = useRef<string | null>(null);
  const dragDepthRef = useRef(0);
  const [dragging, setDragging] = useState(false);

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
    onChange({ id: file.name, src, kind: 'image', name: file.name });

    // Start background upload immediately
    const promise = uploadMedia(src, file.name, 'image');
    onUploadStart(promise);
  }, [onChange, onUploadStart]);

  useEffect(() => {
    if (value) return; // already have an image; ignore paste
    const handler = (e: ClipboardEvent) => {
      if (e.defaultPrevented) return;
      const item = Array.from(e.clipboardData?.items || [])
        .find(i => i.type.startsWith('image/'));
      if (!item) return;
      e.preventDefault();
      const file = item.getAsFile();
      if (file) handleFile(file);
    };
    document.addEventListener('paste', handler);
    return () => document.removeEventListener('paste', handler);
  }, [value, handleFile]);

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
    onChange(null);
  }, [onChange]);

  return (
    <div>
      <div className="activation__title">Drop your product</div>
      <div className="activation__subtitle">Upload a clear photo of the product you want to advertise.</div>
      <div
        className={`activation__drop-zone${value ? ' activation__drop-zone--filled' : ''}${dragging && !value ? ' activation__drop-zone--drag' : ''}`}
        onClick={() => !value && fileRef.current?.click()}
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
          </>
        )}
      </div>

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
