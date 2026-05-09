'use client';

import { useState, useEffect } from 'react';
import useSWR from 'swr';
import { getWorkspaceId } from './workspace';

export interface UploadRow {
  id: string;
  filename: string;
  public_url: string;
  type: 'image' | 'video';
  size_bytes: number;
  mime_type: string;
  created_at: string;
}

export function useUploads() {
  const [workspaceId, setWorkspaceId] = useState<string | null>(null);

  useEffect(() => {
    getWorkspaceId().then(setWorkspaceId).catch(() => {});
  }, []);

  const { data, isLoading, mutate } = useSWR(
    workspaceId ? ['uploads', workspaceId] : null,
    async ([, wsId]) => {
      const res = await fetch(`/api/uploads?workspace_id=${wsId}`);
      if (!res.ok) throw new Error('Failed to fetch uploads');
      const d = await res.json();
      return d.uploads as UploadRow[];
    },
    { revalidateOnFocus: false, dedupingInterval: 60_000 },
  );

  return { uploads: data ?? [], loading: isLoading, mutate };
}
