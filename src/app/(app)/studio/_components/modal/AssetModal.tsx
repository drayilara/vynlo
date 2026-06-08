'use client';

import React from 'react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Icon } from '@/app/(app)/studio/_components/ui/Icon';
import { ConfirmDeleteModal } from '@/app/(app)/studio/_components/output/HistoryItem';
import { useStudio } from '@/app/(app)/studio/_lib/studio-context';
import { getDisplaySrc, downloadAsset } from '@/app/(app)/studio/_lib/asset-utils';
import { USE_IN_TOOL_ROUTES, getUseInOptions } from '@/app/(app)/studio/_lib/asset-pipe-config';
import type { Asset } from '@/app/(app)/studio/_lib/types';
import { getModelDisplayName } from '@/app/(app)/studio/_lib/payload-builders';

interface AssetModalProps {
  item: Asset;
  allItems: Asset[];
  onClose: () => void;
  onNavigate: (item: Asset) => void;
  onUseAssetIn?: (asset: Asset, toolId: string) => void;
  onDeleteAsset?: (asset: Asset) => void;
  onSaveAsActor?: (asset: Asset) => void;
  hidePrompt?: boolean;
  hideDetails?: boolean;
  primaryToolId?: string;
}

export function AssetModal({ item, allItems, onClose, onNavigate, onUseAssetIn, onDeleteAsset, onSaveAsActor, hidePrompt, hideDetails, primaryToolId }: AssetModalProps) {
  const { isMobile } = useStudio();
  const idx = allItems.findIndex(x => x.id === item.id);
  const prev = idx > 0 ? allItems[idx - 1] : null;
  const next = idx < allItems.length - 1 ? allItems[idx + 1] : null;
  const [copied, setCopied] = React.useState(false);
  const [pendingDelete, setPendingDelete] = React.useState(false);

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft' && prev) onNavigate(prev);
      if (e.key === 'ArrowRight' && next) onNavigate(next);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [item, prev, next, onClose, onNavigate]);

  // Reset copied state when navigating to a different asset
  React.useEffect(() => { setCopied(false); }, [item.id]);

  const isVideo = item.kind === 'video';
  const prompt = item.prompt || '';
  const useInOptions = getUseInOptions(item.kind);

  // Rail layout: the image-edit tool gets a full-width button below the grid;
  // everything else sits in the grid, with the primary tool ordered first.
  const editToolId = useInOptions.find(t => USE_IN_TOOL_ROUTES[t].media === 'image');
  const gridOptions = useInOptions.filter(t => t !== editToolId);
  const orderedGrid = primaryToolId
    ? [primaryToolId, ...gridOptions.filter(t => t !== primaryToolId)]
    : gridOptions;

  const handleCopy = () => {
    if (!prompt) return;
    navigator.clipboard.writeText(prompt).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  if (isMobile) {
    return (
      <div className="modal-overlay modal-overlay--mobile" onClick={onClose}>
        <div className="modal modal--mobile" onClick={e => e.stopPropagation()}>
          {/* Top bar — counter left, close right */}
          <div className="modal-m__topbar">
            <span className="modal-m__counter">{idx + 1} / {allItems.length}</span>
            <button className="modal-m__close" onClick={onClose} type="button" aria-label="Close">
              <Icon name="close" />
            </button>
          </div>

          {/* Asset fills most of the screen */}
          <div className="modal-m__stage">
            {prev && (
              <button className="modal-m__nav modal-m__nav--left" type="button" onClick={() => onNavigate(prev)} aria-label="Previous">
                <Icon name="chevron_left" />
              </button>
            )}
            <div className="modal__asset-frame" data-kind={item.kind}>
              {isVideo
                ? <video src={item.src} controls playsInline autoPlay loop />
                : <img src={getDisplaySrc(item)} alt="" />
              }
            </div>
            {next && (
              <button className="modal-m__nav modal-m__nav--right" type="button" onClick={() => onNavigate(next)} aria-label="Next">
                <Icon name="chevron_right" />
              </button>
            )}
          </div>

          {/* Bottom action bar — icon buttons */}
          <div className="modal-m__actions">
            <button className="modal-m__action" type="button" onClick={() => downloadAsset(item)} title="Download">
              <Icon name="download" />
            </button>

            <DropdownMenu.Root>
              <DropdownMenu.Trigger asChild>
                <button className="modal-m__action" type="button" title="More">
                  <Icon name="more_horiz" />
                </button>
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content className="asset-menu" sideOffset={8} align="center">
                  {prompt && (
                    <DropdownMenu.Item className="asset-menu__item" onSelect={handleCopy}>
                      <Icon name="content_copy" />
                      <span className="asset-menu__label">Copy prompt</span>
                    </DropdownMenu.Item>
                  )}
                  {useInOptions.map((toolId) => {
                    const route = USE_IN_TOOL_ROUTES[toolId];
                    return (
                      <DropdownMenu.Item key={toolId} className="asset-menu__item" onSelect={() => { onUseAssetIn?.(item, toolId); onClose(); }}>
                        <Icon name={route.icon} />
                        <span className="asset-menu__label">{route.label}</span>
                      </DropdownMenu.Item>
                    );
                  })}
                  {!isVideo && onSaveAsActor && (
                    <DropdownMenu.Item className="asset-menu__item" onSelect={() => onSaveAsActor(item)}>
                      <Icon name="person_add" />
                      <span className="asset-menu__label">Save as actor</span>
                    </DropdownMenu.Item>
                  )}
                  <DropdownMenu.Separator className="asset-menu__sep" />
                  <DropdownMenu.Item className="asset-menu__item asset-menu__item--danger" onSelect={() => setPendingDelete(true)}>
                    <Icon name="delete" />
                    <span className="asset-menu__label">Delete</span>
                  </DropdownMenu.Item>
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
          </div>

          {pendingDelete && (
            <ConfirmDeleteModal
              asset={item}
              onCancel={() => setPendingDelete(false)}
              onConfirm={() => { setPendingDelete(false); onDeleteAsset?.(item); onClose(); }}
            />
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        {/* Top-left close */}
        <button className="modal__close" onClick={onClose} type="button" title="Close (Esc)">
          <Icon name="close" />
        </button>

        {/* Stage with peeks */}
        <div className="modal__stage">
          {prev && (
            <button
              className="modal__peek modal__peek--left"
              onClick={() => onNavigate(prev)}
              type="button"
              aria-label="Previous"
            >
              {prev.kind === 'video'
                ? <video src={prev.src} muted playsInline preload="metadata" />
                : <img src={getDisplaySrc(prev)} alt="" />
              }
              <span className="modal__peek-chip">
                <Icon name="chevron_left" />
              </span>
            </button>
          )}

          <div className="modal__asset">
            <div className="modal__asset-frame" data-kind={item.kind}>
              {isVideo
                ? <video src={item.src} controls playsInline autoPlay loop />
                : <img src={getDisplaySrc(item)} alt="" />
              }
            </div>
            <div className="modal__counter">{idx + 1} / {allItems.length}</div>
          </div>

          {next && (
            <button
              className="modal__peek modal__peek--right"
              onClick={() => onNavigate(next)}
              type="button"
              aria-label="Next"
            >
              {next.kind === 'video'
                ? <video src={next.src} muted playsInline preload="metadata" />
                : <img src={getDisplaySrc(next)} alt="" />
              }
              <span className="modal__peek-chip">
                <Icon name="chevron_right" />
              </span>
            </button>
          )}
        </div>

        {/* Right rail -- metadata */}
        <aside className="modal__rail" data-actions-top={hidePrompt && hideDetails || undefined}>
          <div className="modal__rail-body">
            {!hidePrompt && (
              <div className="rail-section">
                <div className="rail-section__head">
                  <Icon name="short_text" />
                  <span className="rail-section__title">Prompt</span>
                  {prompt && (
                    <button
                      className="rail-copy"
                      type="button"
                      title={copied ? 'Copied!' : 'Copy prompt'}
                      onClick={handleCopy}
                      style={copied ? { color: 'var(--accent)' } : undefined}
                    >
                      <Icon name={copied ? 'check' : 'content_copy'} /> {copied ? 'Copied' : 'Copy'}
                    </button>
                  )}
                </div>
                {prompt ? (
                  <div className="rail-prompt">{prompt}</div>
                ) : (
                  <div className="rail-prompt" style={{ color: 'var(--muted)' }}>No prompt</div>
                )}
              </div>
            )}

            {!hideDetails && (
              <div className="rail-section">
                <div className="rail-section__head">
                  <Icon name="tune" />
                  <span className="rail-section__title">Details</span>
                </div>
                <dl className="rail-dl">
                  <div><dt>Type</dt><dd>{isVideo ? 'Video' : 'Image'}</dd></div>
                  <div><dt>Model</dt><dd>{item.model ? getModelDisplayName(item.model) : '—'}</dd></div>
                  {isVideo && item.duration && <div><dt>Duration</dt><dd>{typeof item.duration === 'number' ? `${item.duration}s` : String(item.duration)}</dd></div>}
                  <div><dt>Credits</dt><dd>{item.creditCost != null ? item.creditCost : '—'}</dd></div>
                  <div><dt>Created</dt><dd>{item.createdAt ? new Date(item.createdAt).toLocaleDateString() : '—'}</dd></div>
                </dl>
              </div>
            )}

          </div>

          <div className="modal__rail-actions">
            {orderedGrid.map((toolId) => {
              const route = USE_IN_TOOL_ROUTES[toolId];
              const isPrimary = toolId === primaryToolId;
              return (
                <button
                  key={toolId}
                  className={'rail-action' + (isPrimary ? ' rail-action--primary' : '')}
                  type="button"
                  onClick={() => { onUseAssetIn?.(item, toolId); onClose(); }}
                >
                  <Icon name={route.icon} /> {route.label}
                </button>
              );
            })}
            {editToolId && (
              <button
                key={editToolId}
                className="rail-action rail-action--full"
                type="button"
                onClick={() => { onUseAssetIn?.(item, editToolId); onClose(); }}
              >
                <Icon name={USE_IN_TOOL_ROUTES[editToolId].icon} /> {USE_IN_TOOL_ROUTES[editToolId].label}
              </button>
            )}
            {useInOptions.length > 0 && <div className="rail-actions__sep" />}
            <button className={'rail-action rail-action--download' + (!primaryToolId ? ' rail-action--primary' : '')} type="button" onClick={() => downloadAsset(item)}><Icon name="download" /> Download</button>
            <button className="rail-action rail-action--danger" type="button" onClick={() => setPendingDelete(true)}><Icon name="delete" /> Delete</button>
          </div>
        </aside>

        {pendingDelete && (
          <ConfirmDeleteModal
            asset={item}
            onCancel={() => setPendingDelete(false)}
            onConfirm={() => {
              setPendingDelete(false);
              onDeleteAsset?.(item);
              onClose();
            }}
          />
        )}
      </div>
    </div>
  );
}
