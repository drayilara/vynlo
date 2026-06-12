'use client';

import { useState, useRef } from 'react';
import type { UploadedImage, VideoModel, ImageMode } from '@/app/(app)/studio/_lib/types';
import { getModelCaps, VIDEO_MODEL_NAMES } from '@/app/(app)/studio/_lib/video-utils';
import { toast } from '@/lib/toast';
import { UploadZone } from '../ui/UploadZone';
import { Icon } from '../ui/Icon';
import { ImagePreviewModal } from '../ui/ImagePreviewModal';
import { UrlCandidatePicker } from '../ui/UrlCandidatePicker';
import dynamic from 'next/dynamic';
import { useActors } from '@/app/(app)/studio/_lib/use-actors';
import { useUrlImport } from '@/app/(app)/studio/_lib/use-url-import';

const ActorPickerModal = dynamic(
  () => import('../modal/ActorPickerModal').then(m => ({ default: m.ActorPickerModal })),
  { ssr: false }
);

interface VideoImageUploaderProps {
  images: UploadedImage[];
  imageMode: ImageMode;
  model: VideoModel;
  onChange: (patch: { images?: UploadedImage[]; imageMode?: ImageMode }) => void;
}

export function VideoImageUploader({ images, imageMode, model, onChange }: VideoImageUploaderProps) {
  const [actorPickerOpen, setActorPickerOpen] = useState(false);
  const actorTargetSlotRef = useRef<number>(0);
  const { systemActors, userActors, favoriteIds, toggleFavorite, uploadActor, deleteActor, renameActor } = useActors();

  const openActorPicker = (slot: number) => {
    actorTargetSlotRef.current = slot;
    setActorPickerOpen(true);
  };

  const caps = getModelCaps(model);
  const filled = images.filter(i => !!i.url);
  const showModeToggle = caps.multiRef && caps.framesSupported !== false;
  const { formats, maxSizeMB } = caps.imageConstraints;
  const maxSizeBytes = maxSizeMB * 1024 * 1024;
  const uploadSub = <>{formats} up to {maxSizeMB}MB &middot; <span className="upload__link">browse</span> or drag from your assets</>;

  const rejectOversize = ({ sizeBytes }: { sizeBytes: number; name: string }) => {
    const modelName = VIDEO_MODEL_NAMES[model as VideoModel] ?? 'This model';
    const mb = (sizeBytes / 1024 / 1024).toFixed(1);
    toast.error(`This image is ${mb} MB. ${modelName} accepts images up to ${maxSizeMB} MB — use a smaller file or switch models.`);
  };

  /* ── Mode switch with image preservation ── */

  const switchMode = (mode: ImageMode) => {
    if (mode === imageMode) return;
    if (mode === 'refs') {
      onChange({ imageMode: 'refs', images: filled.map((img, idx) => ({ ...img, slot: idx })) });
    } else {
      onChange({ imageMode: 'frames', images: filled.slice(0, 2).map((img, idx) => ({ ...img, slot: idx })) });
    }
  };

  /* ── Slot operations ── */

  const setSlot = (slot: number, url: string, name?: string, coverUrl?: string, sizeBytes?: number) => {
    const existing = images.find(i => i.slot === slot);
    if (existing) {
      onChange({ images: images.map(i => i.slot === slot ? { ...i, url, name, coverUrl, sizeBytes } : i) });
    } else {
      onChange({ images: [...images, { url, slot, name, coverUrl, sizeBytes }] });
    }
  };

  const clearSlot = (slot: number) => {
    if (imageMode === 'frames') {
      onChange({ images: images.map(i => i.slot === slot ? { ...i, url: '', name: undefined, coverUrl: undefined } : i) });
    } else {
      const kept = images.filter(i => i.slot !== slot);
      onChange({ images: kept.map((img, idx) => ({ ...img, slot: idx })) });
    }
  };

  const addRef = (url: string, name?: string, coverUrl?: string, sizeBytes?: number) => {
    if (filled.length >= caps.maxImages) return;
    const nextSlot = images.length;
    onChange({ images: [...images, { url, slot: nextSlot, name, coverUrl, sizeBytes }] });
  };

  /* ── Render ── */

  const frame1 = images.find(i => i.slot === 0);
  const frame2 = images.find(i => i.slot === 1);
  const atCap = filled.length >= caps.maxImages;

  const urlFrame1 = useUrlImport({ maxSizeBytes, onResult: r => setSlot(0, r.url, r.filename, undefined, r.sizeBytes) });
  const urlFrame2 = useUrlImport({ maxSizeBytes, onResult: r => setSlot(1, r.url, r.filename, undefined, r.sizeBytes) });
  const urlRef = useUrlImport({ maxSizeBytes, onResult: r => addRef(r.url, r.filename, undefined, r.sizeBytes) });

  return (
    <div className="vid-uploader">
      {showModeToggle && (
        <div className="vid-uploader__mode-toggle">
          <button type="button" data-active={imageMode === 'frames'} onClick={() => switchMode('frames')}>
            First & Last frame
            {imageMode === 'frames' && filled.length > 0 && <span className="vid-uploader__dot" />}
          </button>
          <button type="button" data-active={imageMode === 'refs'} onClick={() => switchMode('refs')}>
            Reference images
            {imageMode === 'refs' && filled.length > 0 && <span className="vid-uploader__dot" />}
          </button>
        </div>
      )}

      {imageMode === 'frames' && caps.framesSupported !== false ? (
        <>
          <div className="vid-uploader__frames">
            <UploadZone
              image={frame1?.coverUrl || frame1?.url || null}
              label="First frame"
              sub={uploadSub}
              name={frame1?.name}
              slotId="video-create.frame1"
              maxSizeBytes={maxSizeBytes}
              onReject={rejectOversize}
              onClear={() => clearSlot(0)}
              onAsset={(a) => setSlot(0, a.src, a.name || a.id, a.coverSrc, a.sizeBytes)}
              onUrl={urlFrame1.importUrl}
              urlResolving={urlFrame1.resolving}
            />
            <UploadZone
              image={frame2?.coverUrl || frame2?.url || null}
              label="Last frame"
              sub={uploadSub}
              name={frame2?.name}
              slotId="video-create.frame2"
              maxSizeBytes={maxSizeBytes}
              onReject={rejectOversize}
              onClear={() => clearSlot(1)}
              onAsset={(a) => setSlot(1, a.src, a.name || a.id, a.coverSrc, a.sizeBytes)}
              onUrl={urlFrame2.importUrl}
              urlResolving={urlFrame2.resolving}
            />
          </div>
          <div className="upload__divider"><span>or</span></div>
          <button
            type="button"
            className="upload__actors-btn"
            onClick={() => openActorPicker(!frame1?.url ? 0 : !frame2?.url ? 1 : 1)}
          >
            <Icon name="person" /> Browse actors
          </button>
        </>
      ) : (
        <RefsMode
          images={images}
          filled={filled}
          atCap={atCap}
          maxImages={caps.maxImages}
          onAdd={addRef}
          onClear={clearSlot}
          formats={formats}
          maxSizeMB={maxSizeMB}
          maxSizeBytes={maxSizeBytes}
          onReject={rejectOversize}
          onBrowseActors={() => openActorPicker(-1)}
          onUrl={urlRef.importUrl}
          urlResolving={urlRef.resolving}
        />
      )}

      <UrlCandidatePicker {...urlFrame1.picker} />
      <UrlCandidatePicker {...urlFrame2.picker} />
      <UrlCandidatePicker {...urlRef.picker} />

      <ActorPickerModal
        open={actorPickerOpen}
        onOpenChange={setActorPickerOpen}
        actors={systemActors}
        userActors={userActors}
        favoriteIds={favoriteIds}
        onToggleFavorite={toggleFavorite}
        onUploadActor={uploadActor}
        onDeleteActor={deleteActor}
        onRenameActor={renameActor}
        onSelect={(actor) => {
          const slot = actorTargetSlotRef.current;
          if (slot === -1) addRef(actor.image_url, actor.name ?? undefined, actor.cover_url ?? undefined);
          else setSlot(slot, actor.image_url, actor.name ?? undefined, actor.cover_url ?? undefined);
        }}
      />
    </div>
  );
}

/* ── Refs Mode ── */

function RefsMode({
  images, filled, atCap, maxImages, onAdd, onClear, formats, maxSizeMB, maxSizeBytes, onReject, onBrowseActors, onUrl, urlResolving,
}: {
  images: UploadedImage[];
  filled: UploadedImage[];
  atCap: boolean;
  maxImages: number;
  onAdd: (url: string, name?: string, coverUrl?: string, sizeBytes?: number) => void;
  onClear: (slot: number) => void;
  formats: string;
  maxSizeMB: number;
  maxSizeBytes: number;
  onReject: (file: { sizeBytes: number; name: string }) => void;
  onBrowseActors: () => void;
  onUrl: (url: string) => void;
  urlResolving: boolean;
}) {
  const [previewSrc, setPreviewSrc] = useState<string | null>(null);

  return (
    <>
      {/* Thumbnail row — only when images exist */}
      {filled.length > 0 && (
        <div className="vid-uploader__thumbs">
          {filled.map((img) => (
            <div key={img.slot} className="vid-uploader__thumb" onClick={() => setPreviewSrc(img.coverUrl || img.url)}>
              <img src={img.coverUrl || img.url} alt="" />
              <span className="vid-uploader__thumb-zoom">
                <Icon name="open_in_full" size={14} />
              </span>
              <button type="button" className="vid-uploader__thumb-x" onClick={(e) => { e.stopPropagation(); onClear(img.slot); }} aria-label="Remove image">
                <Icon name="close" size={12} />
              </button>
            </div>
          ))}
        </div>
      )}

      <ImagePreviewModal
        open={!!previewSrc}
        onOpenChange={(open) => { if (!open) setPreviewSrc(null); }}
        src={previewSrc}
      />

      {/* Single upload zone — always visible until cap */}
      {!atCap ? (
        <UploadZone
          label="Drop reference images"
          sub={<>{formats} up to {maxSizeMB}MB &middot; <span className="upload__link">browse</span> or drag from your assets &middot; {filled.length} / {maxImages} images</>}
          slotId="video-create.ref"
          maxSizeBytes={maxSizeBytes}
          onReject={onReject}
          onAsset={(a) => onAdd(a.src, a.name || a.id, a.coverSrc, a.sizeBytes)}
          onBrowseActors={onBrowseActors}
          onUrl={onUrl}
          urlResolving={urlResolving}
        />
      ) : (
        <div className="vid-uploader__cap">You&apos;ve added the maximum of {maxImages} images</div>
      )}
    </>
  );
}
