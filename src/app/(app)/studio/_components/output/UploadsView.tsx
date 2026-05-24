'use client';

import React from 'react';
import { Icon } from '@/app/(app)/studio/_components/ui/Icon';
import { HistoryItem } from '@/app/(app)/studio/_components/output/HistoryItem';
import { AssetModal } from '@/app/(app)/studio/_components/modal/AssetModal';
import { useUploads } from '@/app/(app)/studio/_lib/use-uploads';
import { useAssetPipe } from '@/app/(app)/studio/_lib/use-asset-pipe';
import { getWorkspaceId } from '@/app/(app)/studio/_lib/workspace';
import type { Asset } from '@/app/(app)/studio/_lib/types';

const ACCEPTED_TYPES = ['image/png', 'image/jpeg'];
const MAX_SIZE = 50 * 1024 * 1024;
const ACCEPT_STR = '.png,.jpg,.jpeg';

interface UploadsViewProps {
  onSaveAsActor?: (asset: Asset) => void;
}

export function UploadsView({ onSaveAsActor }: UploadsViewProps) {
  const { uploads, loading, mutate } = useUploads();
  const pipeAsset = useAssetPipe();
  const [openItem, setOpenItem] = React.useState<Asset | null>(null);
  const [uploading, setUploading] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const uploadFiles = React.useCallback(async (files: FileList | File[]) => {
    const valid = Array.from(files).filter(f =>
      ACCEPTED_TYPES.includes(f.type) && f.size <= MAX_SIZE,
    );
    if (valid.length === 0) return;
    setUploading(true);
    try {
      const wsId = await getWorkspaceId();
      await Promise.all(valid.map(async (file) => {
        const fd = new FormData();
        fd.append('file', file);
        fd.append('type', 'image');
        fd.append('workspace_id', wsId);
        await fetch('/api/upload', { method: 'POST', body: fd });
      }));
      await mutate();
    } finally {
      setUploading(false);
    }
  }, [mutate]);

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
