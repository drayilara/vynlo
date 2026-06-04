'use client';

import { useState, useRef, useMemo, useCallback } from 'react';
import Skeleton from 'react-loading-skeleton';
import 'react-loading-skeleton/dist/skeleton.css';
import { Modal, ModalTitle } from '../ui/Modal';
import { Icon } from '../ui/Icon';
import { ImagePreviewModal } from '../ui/ImagePreviewModal';
import { useStudio } from '@/app/(app)/studio/_lib/studio-context';
import { toast } from '@/lib/toast';
import type { UserActor } from '@/app/(app)/studio/_lib/use-actors';

const capitalize = (s: string | null | undefined): string =>
  s ? s.charAt(0).toUpperCase() + s.slice(1) : 'Untitled';

/* ── Types ── */
export interface Actor {
  id: string;
  name: string;
  image_url: string;
  cover_url?: string | null;
  gender: 'female' | 'male';
  age_range: '18-25' | '25-35' | '35+';
  vertical: string;
  featured?: boolean;
}

type View = 'library' | 'my-actors' | 'favorites';

interface PreviewTarget {
  id: string;
  image_url: string;
  cover_url?: string | null;
  name: string | null;
}

interface ActorPickerModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (actor: { id: string; image_url: string; cover_url?: string | null; name: string | null }) => void;
  actors: Actor[];
  userActors?: UserActor[];
  favoriteIds?: Set<string>;
  onToggleFavorite?: (actorId: string) => void;
  onUploadActor?: (file: File, name?: string) => Promise<void>;
  onDeleteActor?: (id: string) => Promise<void>;
  onRenameActor?: (id: string, name: string) => Promise<void>;
}

/* ── Filter config ── */
const GENDER_OPTIONS = [
  { label: 'Female', value: 'female' },
  { label: 'Male', value: 'male' },
];

const NICHE_OPTIONS = [
  { label: 'Beauty', value: 'beauty' },
  { label: 'Fitness', value: 'fitness' },
  { label: 'Fashion', value: 'fashion' },
  { label: 'Professional', value: 'professional' },
];

const AGE_OPTIONS = [
  { label: '18-25', value: '18-25' },
  { label: '25-35', value: '25-35' },
  { label: '35+', value: '35+' },
];

const EMPTY_USER_ACTORS: UserActor[] = [];

/* ── Filter pill row ── */
function FilterRow({ label, options, value, onChange }: {
  label: string;
  options: { label: string; value: string }[];
  value: Set<string>;
  onChange: (v: Set<string>) => void;
}) {
  const toggle = (v: string) => {
    const next = new Set(value);
    if (next.has(v)) next.delete(v); else next.add(v);
    onChange(next);
  };

  return (
    <div className="actor-picker__filter-row">
      <span className="actor-picker__filter-label">{label}</span>
      <div className="actor-picker__pills">
        {options.map(opt => (
          <button
            key={opt.value}
            type="button"
            className="actor-picker__pill"
            data-active={value.has(opt.value) || undefined}
            onClick={() => toggle(opt.value)}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function ActorPickerModal({
  open, onOpenChange, onSelect, actors,
  userActors = EMPTY_USER_ACTORS, favoriteIds, onToggleFavorite,
  onUploadActor, onDeleteActor, onRenameActor,
}: ActorPickerModalProps) {
  const { isMobile } = useStudio();
  const [view, setView] = useState<View>('library');
  const [gender, setGender] = useState<Set<string>>(() => new Set());
  const [niche, setNiche] = useState<Set<string>>(() => new Set());
  const [age, setAge] = useState<Set<string>>(() => new Set());
  const [preview, setPreview] = useState<PreviewTarget | null>(null);
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);

  // Upload flow
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadingCount, setUploadingCount] = useState(0);

  // Rename flow
  const [renameTarget, setRenameTarget] = useState<UserActor | null>(null);
  const [renameName, setRenameName] = useState('');

  // Delete flow
  const [deleteTarget, setDeleteTarget] = useState<UserActor | null>(null);
  const [deleting, setDeleting] = useState(false);

  const filtered = useMemo(() => {
    return actors.filter(a => {
      if (gender.size > 0 && !gender.has(a.gender)) return false;
      if (niche.size > 0 && !niche.has(a.vertical)) return false;
      if (age.size > 0 && !age.has(a.age_range)) return false;
      return true;
    });
  }, [actors, gender, niche, age]);

  const handleSelect = useCallback((actor: { id: string; image_url: string; cover_url?: string | null; name: string | null }) => {
    onSelect(actor);
    onOpenChange(false);
  }, [onSelect, onOpenChange]);

  const handleFilterChange = (setter: (v: Set<string>) => void) => (v: Set<string>) => {
    setView('library');
    setter(v);
  };

  // Upload — immediate, no name prompt
  const handleFileSelect = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !onUploadActor) return;
    setUploadingCount(c => c + 1);
    try {
      await onUploadActor(file);
      toast.success('Actor added');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to upload actor');
    } finally {
      setUploadingCount(c => c - 1);
    }
  }, [onUploadActor]);

  // Rename
  const openRename = useCallback((ua: UserActor) => {
    setRenameTarget(ua);
    setRenameName(ua.name || '');
  }, []);

  const handleRenameConfirm = useCallback(async () => {
    if (!renameTarget || !onRenameActor) return;
    await onRenameActor(renameTarget.id, renameName.trim());
    setRenameTarget(null);
    setRenameName('');
  }, [renameTarget, renameName, onRenameActor]);

  // Delete handlers
  const handleDeleteConfirm = useCallback(async () => {
    if (!deleteTarget || !onDeleteActor) return;
    setDeleting(true);
    try {
      await onDeleteActor(deleteTarget.id);
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }, [deleteTarget, onDeleteActor]);

  const activeFilterCount = gender.size + niche.size + age.size;

  const navItems = (
    <>
      <button type="button" className="actor-picker__nav-item" data-active={view === 'library' || undefined} onClick={() => setView('library')}>
        <Icon name="groups" />
        <span>All Vynlo Actors</span>
      </button>
      <button type="button" className="actor-picker__nav-item" data-active={view === 'my-actors' || undefined} onClick={() => setView('my-actors')}>
        <Icon name="person_add" />
        <span>My actors</span>
      </button>
      <button type="button" className="actor-picker__nav-item" data-active={view === 'favorites' || undefined} onClick={() => setView('favorites')}>
        <Icon name="favorite" />
        <span>Favorites</span>
      </button>
    </>
  );

  const filterRows = (
    <div className="actor-picker__filters">
      <FilterRow label="Gender" options={GENDER_OPTIONS} value={gender} onChange={handleFilterChange(setGender)} />
      <FilterRow label="Niche" options={NICHE_OPTIONS} value={niche} onChange={handleFilterChange(setNiche)} />
      <FilterRow label="Age" options={AGE_OPTIONS} value={age} onChange={handleFilterChange(setAge)} />
    </div>
  );

  return (
    <>
    <Modal open={open} onOpenChange={onOpenChange} width={1240}>
      <div className="actor-picker">
        <div className="actor-picker__header">
          <ModalTitle className="actor-picker__title">Browse actors</ModalTitle>
          {isMobile && (
            <button type="button" className="actor-picker__filter-btn" onClick={() => setFilterSheetOpen(true)}>
              <Icon name="tune" />
              {activeFilterCount > 0 && (
                <span className="actor-picker__filter-btn-badge">{activeFilterCount}</span>
              )}
            </button>
          )}
        </div>

        {isMobile && (
          <div className="actor-picker__mobile-nav">
            {navItems}
          </div>
        )}

        <div className="actor-picker__body">
          {!isMobile && (
            <div className="actor-picker__sidebar">
              {navItems}
              <div className="actor-picker__divider" />
              {filterRows}
            </div>
          )}

          <div className="actor-picker__grid-wrap">
            {/* ── My Actors view ── */}
            {view === 'my-actors' ? (
              userActors.length > 0 || uploadingCount > 0 ? (
                <div className="actor-picker__grid">
                  <button type="button" className="actor-picker__upload-card" onClick={() => fileInputRef.current?.click()}>
                    <Icon name="cloud_upload" />
                    <span>Upload actor</span>
                  </button>
                  {Array.from({ length: uploadingCount }).map((_, i) => (
                    <div key={`uploading-${i}`} className="actor-picker__card actor-picker__card--loading" aria-hidden>
                      <div className="actor-picker__card-img">
                        <Skeleton containerClassName="actor-picker__card-skeleton" height="100%" width="100%" baseColor="#1A1A1A" highlightColor="#2C2C2C" borderRadius={0} />
                      </div>
                      <div className="actor-picker__card-info">
                        <Skeleton width={80} baseColor="#1A1A1A" highlightColor="#2C2C2C" />
                      </div>
                    </div>
                  ))}
                  {userActors.map(ua => (
                    <div key={ua.id} className="actor-picker__card">
                      <div className="actor-picker__card-img" onClick={() => handleSelect({ id: ua.id, image_url: ua.image_url, cover_url: ua.cover_url, name: ua.name })}>
                        <img src={ua.cover_url || ua.image_url} alt={ua.name || 'Actor'} loading="lazy" />
                        <button type="button" className="actor-picker__card-expand" onClick={(e) => { e.stopPropagation(); setPreview({ id: ua.id, image_url: ua.image_url, cover_url: ua.cover_url, name: ua.name }); }} title="Preview">
                          <Icon name="open_in_full" />
                        </button>
                      </div>
                      <div className="actor-picker__card-info">
                        <span className="actor-picker__card-name">{capitalize(ua.name)}</span>
                        <div className="actor-picker__card-actions">
                          {onRenameActor ? (
                            <button type="button" className="actor-picker__card-edit" onClick={() => openRename(ua)} title="Rename">
                              <Icon name="edit" />
                            </button>
                          ) : null}
                          {onDeleteActor ? (
                            <button type="button" className="actor-picker__card-delete" onClick={() => setDeleteTarget(ua)} title="Delete">
                              <Icon name="delete" />
                            </button>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="actor-picker__view-empty">
                  <Icon name="person_add" />
                  <p className="actor-picker__view-empty-title">My actors</p>
                  <p className="actor-picker__view-empty-sub">Upload your own reference images to use as actors</p>
                  <button type="button" className="actor-picker__upload-btn" onClick={() => fileInputRef.current?.click()}>
                    <Icon name="upload" /> Upload actor
                  </button>
                </div>
              )

            /* ── Favorites view ── */
            ) : view === 'favorites' ? (
              (() => {
                const favActors = favoriteIds ? actors.filter(a => favoriteIds.has(a.id)) : [];
                return favActors.length > 0 ? (
                  <div className="actor-picker__grid">
                    {favActors.map(actor => (
                      <div key={actor.id} className="actor-picker__card">
                        <div className="actor-picker__card-img" onClick={() => handleSelect(actor)}>
                          <img src={actor.cover_url || actor.image_url} alt={actor.name} loading="lazy" />
                          <button type="button" className="actor-picker__card-expand" onClick={(e) => { e.stopPropagation(); setPreview(actor); }} title="Preview">
                            <Icon name="open_in_full" />
                          </button>
                        </div>
                        <div className="actor-picker__card-info">
                          <span className="actor-picker__card-name">{capitalize(actor.name)}</span>
                          {onToggleFavorite ? (
                            <button
                              type="button"
                              className="actor-picker__card-fav"
                              data-active
                              onClick={() => onToggleFavorite(actor.id)}
                              title="Remove from favorites"
                            >
                              <Icon name="favorite" />
                            </button>
                          ) : null}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="actor-picker__view-empty">
                    <Icon name="favorite" />
                    <p className="actor-picker__view-empty-title">Favorites</p>
                    <p className="actor-picker__view-empty-sub">Actors you favorite will appear here for quick access</p>
                  </div>
                );
              })()

            /* ── Library view ── */
            ) : (
              <div className="actor-picker__grid">
                {filtered.length === 0 ? (
                  <p className="actor-picker__empty">No actors match these filters</p>
                ) : (
                  filtered.map(actor => (
                    <div key={actor.id} className="actor-picker__card">
                      <div className="actor-picker__card-img" onClick={() => handleSelect(actor)}>
                        <img src={actor.cover_url || actor.image_url} alt={actor.name} loading="lazy" />
                        <button type="button" className="actor-picker__card-expand" onClick={(e) => { e.stopPropagation(); setPreview(actor); }} title="Preview">
                          <Icon name="open_in_full" />
                        </button>
                      </div>
                      <div className="actor-picker__card-info">
                        <span className="actor-picker__card-name">{capitalize(actor.name)}</span>
                        {onToggleFavorite ? (
                          <button
                            type="button"
                            className="actor-picker__card-fav"
                            data-active={favoriteIds?.has(actor.id) || undefined}
                            onClick={() => onToggleFavorite(actor.id)}
                            title={favoriteIds?.has(actor.id) ? 'Remove from favorites' : 'Add to favorites'}
                          >
                            <Icon name={favoriteIds?.has(actor.id) ? 'favorite' : 'favorite_border'} />
                          </button>
                        ) : null}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Hidden file input for uploads */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        style={{ display: 'none' }}
        onChange={handleFileSelect}
      />

      {/* Mobile filter sheet */}
      {isMobile && (
        <>
          <div
            className={`actor-picker__filter-backdrop${filterSheetOpen ? ' actor-picker__filter-backdrop--open' : ''}`}
            onClick={() => setFilterSheetOpen(false)}
          />
          <div className={`actor-picker__filter-sheet${filterSheetOpen ? ' actor-picker__filter-sheet--open' : ''}`}>
            <div className="actor-picker__filter-sheet-handle" />
            <div className="actor-picker__filter-sheet-header">
              <span className="actor-picker__filter-sheet-title">Filters</span>
              <button type="button" className="actor-picker__filter-btn" onClick={() => setFilterSheetOpen(false)}>
                <Icon name="close" />
              </button>
            </div>
            {filterRows}
          </div>
        </>
      )}
    </Modal>

    {/* ── Rename actor ── */}
    <Modal open={!!renameTarget} onOpenChange={(o) => { if (!o) { setRenameTarget(null); setRenameName(''); } }} width={360}>
      <div className="actor-picker__upload-modal">
        <ModalTitle className="vc-modal__title">Rename actor</ModalTitle>
        <input
          type="text"
          className="actor-picker__name-input"
          placeholder="e.g. Sarah, Gym guy"
          value={renameName}
          onChange={(e) => setRenameName(e.target.value)}
          autoFocus
          onKeyDown={(e) => { if (e.key === 'Enter') handleRenameConfirm(); }}
        />
        <div className="vc-modal__actions">
          <button type="button" className="vc-modal__btn vc-modal__btn--ghost" onClick={() => { setRenameTarget(null); setRenameName(''); }}>Cancel</button>
          <button type="button" className="vc-modal__btn vc-modal__btn--primary" onClick={handleRenameConfirm}>
            Save
          </button>
        </div>
      </div>
    </Modal>

    {/* ── Delete confirmation ── */}
    <Modal open={!!deleteTarget} onOpenChange={(o) => { if (!o) setDeleteTarget(null); }} width={380}>
      <ModalTitle className="vc-modal__title">Delete actor</ModalTitle>
      <p className="vc-modal__subtitle">Are you sure you want to delete {deleteTarget?.name ? `"${capitalize(deleteTarget.name)}"` : 'this actor'}? This can't be undone.</p>
      <div className="vc-modal__actions">
        <button type="button" className="vc-modal__btn vc-modal__btn--ghost" onClick={() => setDeleteTarget(null)}>Cancel</button>
        <button type="button" className="vc-modal__btn vc-modal__btn--danger" onClick={handleDeleteConfirm} disabled={deleting}>
          {deleting ? 'Deleting...' : 'Delete'}
        </button>
      </div>
    </Modal>

    {/* ── Image preview ── */}
    <ImagePreviewModal
      open={!!preview}
      onOpenChange={(o) => { if (!o) setPreview(null); }}
      src={preview?.image_url ?? null}
      title={preview?.name || 'Preview'}
      actions={
        <>
          <button type="button" className="actor-preview__back" onClick={() => setPreview(null)}>
            Back to browse
          </button>
          <button
            type="button"
            className="actor-preview__use"
            onClick={() => { if (preview) handleSelect(preview); setPreview(null); }}
          >
            Use this actor
          </button>
        </>
      }
    />
    </>
  );
}
