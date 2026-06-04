'use client';

import React from 'react';
import { Icon } from '@/app/(app)/studio/_components/ui/Icon';
import { HistoryItem } from '@/app/(app)/studio/_components/output/HistoryItem';
import { AssetModal } from '@/app/(app)/studio/_components/modal/AssetModal';
import { useUploads } from '@/app/(app)/studio/_lib/use-uploads';
import { useAssetPipe } from '@/app/(app)/studio/_lib/use-asset-pipe';
import { useImageUpload } from '@/app/(app)/studio/_lib/use-image-upload';
import type { Asset } from '@/app/(app)/studio/_lib/types';

interface UploadsViewProps {
  onSaveAsActor?: (asset: Asset) => void;
}

export function UploadsView({ onSaveAsActor }: UploadsViewProps) {
  const { uploads, loading, mutate } = useUploads();
  const pipeAsset = useAssetPipe();
  const [openItem, setOpenItem] = React.useState<Asset | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const { uploadFiles, uploading, ACCEPT_STR } = useImageUpload(mutate);

  const assets: Asset[] = uploads.map(u => ({
    id: u.id,
    src: u.public_url,
    kind: u.type as 'image' | 'video',
    name: u.filename,
    origin: 'upload' as const,
  }));

  return (
    <div className="fade-in">
      <input
        ref={fileInputRef}
        type="file"
        accept={ACCEPT_STR}
        multiple
        onChange={(e) => { if (e.target.files?.length) { uploadFiles(e.target.files); e.target.value = ''; } }}
        style={{ display: 'none' }}
      />
      {loading && assets.length === 0 && (
        <div style={{ padding: '24px 12px', fontSize: 13, color: 'var(--muted)', textAlign: 'center' }}>Loading uploads...</div>
      )}
      {!loading && assets.length === 0 && (
        <div style={{ padding: '24px 12px', fontSize: 13, color: 'var(--muted)', textAlign: 'center' }}>No uploads yet</div>
      )}
      <div className="history uploads-grid">
        <button className="upload-card upload-card--new" type="button" onClick={() => fileInputRef.current?.click()} disabled={uploading}>
          <Icon name={uploading ? 'progress_activity' : 'cloud_upload'} />
          <span>{uploading ? 'Uploading…' : 'Upload media'}</span>
        </button>
        {assets.map((a) => (
          <HistoryItem
            key={a.id}
            item={a}
            onOpen={setOpenItem}
            onUseAssetIn={pipeAsset}
            onSaveAsActor={onSaveAsActor}
          />
        ))}
      </div>

      {openItem && (
        <AssetModal
          item={openItem}
          allItems={assets}
          onClose={() => setOpenItem(null)}
          onNavigate={setOpenItem}
          onUseAssetIn={(asset, toolId) => { pipeAsset(asset, toolId); setOpenItem(null); }}
          onSaveAsActor={onSaveAsActor}
        />
      )}
    </div>
  );
}
