'use client';

import { useState, useRef, useCallback } from 'react';
import type { UploadedImage, VideoModel, ImageMode } from '@/app/(app)/studio/_lib/types';
import { getModelCaps } from '@/app/(app)/studio/_lib/video-utils';
import { UploadZone } from '../ui/UploadZone';
import { Icon } from '../ui/Icon';
import { ImagePreviewModal } from '../ui/ImagePreviewModal';
import dynamic from 'next/dynamic';
import { useActors } from '@/app/(app)/studio/_lib/use-actors';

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
  const uploadSub = <>{formats} up to {maxSizeMB}MB &middot; <span className="upload__link">browse</span> or drag from your assets</>;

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

  const setSlot = (slot: number, url: string, name?: string, coverUrl?: string) => {
    const existing = images.find(i => i.slot === slot);
    if (existing) {
      onChange({ images: images.map(i => i.slot === slot ? { ...i, url, name, coverUrl } : i) });
    } else {
      onChange({ images: [...images, { url, slot, name, coverUrl }] });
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

  const addRef = (url: string, name?: string, coverUrl?: string) => {
    if (filled.length >= caps.maxImages) return;
    const nextSlot = images.length;
    onChange({ images: [...images, { url, slot: nextSlot, name, coverUrl }] });
  };

  /* ── Render ── */

  const frame1 = images.find(i => i.slot === 0);
  const frame2 = images.find(i => i.slot === 1);
  const atCap = filled.length >= caps.maxImages;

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
              onClear={() => clearSlot(0)}
              onAsset={(a) => setSlot(0, a.src, a.name || a.id, a.coverSrc)}
            />
            <UploadZone
              image={frame2?.coverUrl || frame2?.url || null}
              label="Last frame"
              sub={uploadSub}
              name={frame2?.name}
              slotId="video-create.frame2"
              onClear={() => clearSlot(1)}
              onAsset={(a) => setSlot(1, a.src, a.name || a.id, a.coverSrc)}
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
          onBrowseActors={() => openActorPicker(-1)}
        />
      )}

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
  images, filled, atCap, maxImages, onAdd, onClear, formats, maxSizeMB, onBrowseActors,
}: {
  images: UploadedImage[];
  filled: UploadedImage[];
  atCap: boolean;
  maxImages: number;
  onAdd: (url: string, name?: string, coverUrl?: string) => void;
  onClear: (slot: number) => void;
  formats: string;
  maxSizeMB: number;
  onBrowseActors: () => void;
}) {
  const [previewSrc, setPreviewSrc] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFiles = useCallback((files: FileList) => {
    for (const file of Array.from(files)) {
      const url = URL.createObjectURL(file);
      onAdd(url, file.name);
    }
  }, [onAdd]);

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) handleFiles(e.target.files);
    e.target.value = '';
  };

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
              <button type="button" className="vid-uploader__thumb-x" onClick={(e) => { e.stopPropagation(); onClear(img.slot); }}>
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
          onAsset={(a) => onAdd(a.src, a.name || a.id, a.coverSrc)}
          onBrowseActors={onBrowseActors}
        />
      ) : (
        <div className="vid-uploader__cap">You&apos;ve added the maximum of {maxImages} images</div>
      )}
    </>
  );
}
