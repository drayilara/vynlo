'use client';

import React from 'react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Icon } from '@/app/(app)/studio/_components/ui/Icon';
import { Modal, ModalTitle, ModalDescription } from '@/app/(app)/studio/_components/ui/Modal';
import { useStudio } from '@/app/(app)/studio/_lib/studio-context';
import { setAssetDragPayload, setActiveDrag, clearActiveDrag, USE_IN_TOOL_ROUTES, getUseInOptions } from '@/app/(app)/studio/_lib/asset-pipe-config';
import { getDisplaySrc, downloadAsset } from '@/app/(app)/studio/_lib/asset-utils';
import type { Asset } from '@/app/(app)/studio/_lib/types';

/* ---- Delete confirmation modal ---- */
export function ConfirmDeleteModal({ asset, count, onConfirm, onCancel }: { asset?: Asset; count?: number; onConfirm: () => void; onCancel: () => void }) {
  const isBulk = (count ?? 0) > 1;
  const title = isBulk ? `Delete ${count} assets?` : 'Delete this asset?';

  return (
    <Modal open onOpenChange={(open) => { if (!open) onCancel(); }}>
      {asset && (
        <div className="vc-modal__preview">
          {asset.kind === 'image'
            ? <img src={getDisplaySrc(asset)} alt="" />
            : <video src={asset.src} muted playsInline loop />
          }
        </div>
      )}
      <div className="vc-modal__icon" style={{ color: 'var(--error-300)' }}>
        <Icon name="warning" filled />
      </div>
      <ModalTitle className="vc-modal__title">{title}</ModalTitle>
      <ModalDescription className="vc-modal__subtitle">This action cannot be undone.</ModalDescription>
      <div className="vc-modal__actions">
        <button type="button" className="vc-modal__btn vc-modal__btn--ghost" onClick={onCancel}>Cancel</button>
        <button type="button" className="vc-modal__btn vc-modal__btn--danger" onClick={onConfirm}>Delete</button>
      </div>
    </Modal>
  );
}

/* ---- HistoryItem ---- */
interface HistoryItemProps {
  item: Asset;
  idx?: number;
  onOpen: (item: Asset) => void;
  selected?: boolean;
  onToggle?: (item: Asset, idx: number, e: React.MouseEvent) => void;
  selectMode?: boolean;
  onUseAssetIn?: (asset: Asset, toolId: string) => void;
  onDeleteAsset?: (asset: Asset) => void;
  onSaveAsActor?: (asset: Asset) => void;
  onSaveAsSystemActor?: (asset: Asset) => void;
  isAdmin?: boolean;
}

export function HistoryItem({ item, idx = 0, onOpen, selected, onToggle, selectMode, onUseAssetIn, onDeleteAsset, onSaveAsActor, onSaveAsSystemActor, isAdmin }: HistoryItemProps) {
  const { isMobile } = useStudio();
  const isImage = item.kind === 'image';
  const videoRef = React.useRef<HTMLVideoElement>(null);
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [pendingDelete, setPendingDelete] = React.useState(false);
  // Ref blocks the card click synchronously — state alone is async and loses the race
  const blockClickRef = React.useRef(false);

  const useInOptions = getUseInOptions(item.kind);

  const requestDelete = React.useCallback(() => {
    blockClickRef.current = true;
    setPendingDelete(true);
  }, []);

  const cancelDelete = React.useCallback(() => {
    setPendingDelete(false);
    // Delay clearing the ref so the bubbled click from Radix dismiss doesn't sneak through
    requestAnimationFrame(() => { blockClickRef.current = false; });
  }, []);

  const handleClick = (e: React.MouseEvent) => {
    if (blockClickRef.current) return;
    if (selectMode || e.shiftKey || e.metaKey || e.ctrlKey) {
      e.preventDefault();
      onToggle?.(item, idx, e);
    } else {
      onOpen(item);
    }
  };

  return (
    <div
      className={'history__item' + (isImage ? ' history__item--image' : '')}
      onClick={handleClick}
      data-selected={selected}
      data-select-mode={selectMode}
      draggable={!selectMode}
      onMouseEnter={() => { if (!isImage) videoRef.current?.play().catch(() => {}); }}
      onMouseLeave={() => {
        if (!isImage && videoRef.current) {
          videoRef.current.pause();
          videoRef.current.currentTime = 0;
        }
      }}
      onDragStart={(e) => {
        if (selectMode) { e.preventDefault(); return; }
        const asset: Asset = { id: item._id || item.id, src: item.src, kind: item.kind, model: item.model, ratio: item.ratio, duration: item.duration, prompt: item.prompt, origin: 'history' };
        setAssetDragPayload(e.dataTransfer, asset);
        setActiveDrag(asset);
        document.body.setAttribute('data-dragging-asset', asset.kind || 'image');
      }}
      onDragEnd={() => {
        clearActiveDrag();
        document.body.removeAttribute('data-dragging-asset');
      }}
    >
      <button
        className="history__check"
        type="button"
        data-selected={selected}
        onClick={(e) => { e.stopPropagation(); onToggle?.(item, idx, e as unknown as React.MouseEvent); }}
        aria-label={selected ? 'Deselect' : 'Select'}
      >
        <svg className="history__check-svg" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M3.5 8.5L6.5 11.5L12.5 4.5" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {isImage
        ? <img src={getDisplaySrc(item)} alt="" />
        : <video ref={videoRef} src={item.src} muted playsInline autoPlay loop />
      }
      {!isImage && item.duration ? (
        <div className="history__meta">
          <span className="dur"><Icon name="play_arrow" filled style={{ fontSize: 12 }} />{item.duration}</span>
        </div>
      ) : null}
      {!isMobile && (
      <div className="history__expand" aria-hidden="true" title="Open">
        <Icon name="open_in_full" />
      </div>
      )}
      {!isMobile && (
      <div className="history__hover-actions">
        {!isImage && <button title="Play" onClick={(e) => { e.stopPropagation(); onOpen(item); }}><Icon name="play_arrow" filled /></button>}
        <button title="Download" onClick={(e) => { e.stopPropagation(); downloadAsset(item); }}><Icon name="download" /></button>

        <DropdownMenu.Root open={menuOpen} onOpenChange={(open) => {
          setMenuOpen(open);
          if (open) {
            blockClickRef.current = true;
          } else {
            // Keep blocked until after Radix's dismiss click has bubbled through
            requestAnimationFrame(() => { blockClickRef.current = false; });
          }
        }}>
          <DropdownMenu.Trigger asChild>
            <button title="More" data-active={menuOpen}>
              <Icon name="more_horiz" />
            </button>
          </DropdownMenu.Trigger>

          <DropdownMenu.Portal>
            <DropdownMenu.Content className="asset-menu" sideOffset={6} align="end">
              {useInOptions.length > 0 && (
                <>
                  <DropdownMenu.Sub>
                    <DropdownMenu.SubTrigger className="asset-menu__item asset-menu__item--sub">
                      <Icon name="arrow_forward" />
                      <span className="asset-menu__label">Use in…</span>
                      <Icon name="chevron_right" />
                    </DropdownMenu.SubTrigger>
                    <DropdownMenu.Portal>
                      <DropdownMenu.SubContent className="asset-menu asset-menu__submenu" sideOffset={6}>
                        {useInOptions.map((toolId) => {
                          const route = USE_IN_TOOL_ROUTES[toolId];
                          return (
                            <DropdownMenu.Item
                              key={toolId}
                              className="asset-menu__item"
                              onSelect={() => onUseAssetIn?.(item, toolId)}
                            >
                              <Icon name={route.icon} />
                              <span className="asset-menu__label">{route.label}</span>
                            </DropdownMenu.Item>
                          );
                        })}
                      </DropdownMenu.SubContent>
                    </DropdownMenu.Portal>
                  </DropdownMenu.Sub>
                  <DropdownMenu.Separator className="asset-menu__sep" />
                </>
              )}

              <DropdownMenu.Item className="asset-menu__item" onSelect={() => onOpen(item)}>
                <Icon name="open_in_full" />
                <span className="asset-menu__label">Open</span>
              </DropdownMenu.Item>
              <DropdownMenu.Item className="asset-menu__item" onSelect={() => downloadAsset(item)}>
                <Icon name="download" />
                <span className="asset-menu__label">Download</span>
              </DropdownMenu.Item>

              {isImage && onSaveAsActor ? (
                <DropdownMenu.Item className="asset-menu__item" onSelect={() => onSaveAsActor(item)}>
                  <Icon name="person_add" />
                  <span className="asset-menu__label">Save as actor</span>
                </DropdownMenu.Item>
              ) : null}

              {isImage && isAdmin && onSaveAsSystemActor ? (
                <DropdownMenu.Item className="asset-menu__item" onSelect={() => onSaveAsSystemActor(item)}>
                  <Icon name="shield_person" />
                  <span className="asset-menu__label">Save as system actor</span>
                </DropdownMenu.Item>
              ) : null}

              <DropdownMenu.Separator className="asset-menu__sep" />

              <DropdownMenu.Item className="asset-menu__item asset-menu__item--danger" onSelect={requestDelete}>
                <Icon name="delete" />
                <span className="asset-menu__label">Delete</span>
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
      </div>
      )}

      {pendingDelete && (
        <ConfirmDeleteModal
          asset={item}
          onCancel={cancelDelete}
          onConfirm={() => { setPendingDelete(false); onDeleteAsset?.(item); requestAnimationFrame(() => { blockClickRef.current = false; }); }}
        />
      )}
    </div>
  );
}
