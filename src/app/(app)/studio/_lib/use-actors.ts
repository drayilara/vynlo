'use client';

import useSWR from 'swr';
import { useCallback, useMemo } from 'react';
import { usePathname } from 'next/navigation';
import { uploadActorImage } from '@/app/(app)/studio/_lib/upload-media';
import type { Actor } from '@/app/(app)/studio/_components/modal/ActorPickerModal';

export interface UserActor {
  id: string;
  image_url: string;
  cover_url: string | null;
  name: string | null;
  created_at: string;
}

interface ActorsResponse {
  actors: Actor[];
  userActors: UserActor[];
  favoriteIds: string[];
  isAdmin: boolean;
}

const WORKSPACE_RE = /^\/workspace\/([^/]+)/;

function extractWorkspaceId(pathname: string): string | undefined {
  const match = pathname.match(WORKSPACE_RE);
  return match?.[1];
}

const fetcher = async (): Promise<ActorsResponse> => {
  const res = await fetch('/api/actors');
  if (!res.ok) throw new Error('Failed to load actors');
  return res.json();
};

export function useActors() {
  const pathname = usePathname();
  const workspaceId = extractWorkspaceId(pathname);

  const { data, error, isLoading, mutate } = useSWR(
    'actors',
    fetcher,
    { revalidateOnFocus: false }
  );

  const favoriteIds = useMemo(
    () => new Set(data?.favoriteIds ?? []),
    [data?.favoriteIds]
  );

  const toggleFavorite = useCallback(async (actorId: string) => {
    if (!data) return;

    const wasFavorited = favoriteIds.has(actorId);
    const nextIds = wasFavorited
      ? data.favoriteIds.filter(id => id !== actorId)
      : [...data.favoriteIds, actorId];

    mutate({ ...data, favoriteIds: nextIds }, false);

    try {
      await fetch(`/api/actors/${actorId}/favorite`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workspace_id: workspaceId }),
      });
    } catch {
      mutate();
    }
  }, [data, favoriteIds, mutate]);

  const uploadActor = useCallback(async (file: File, name?: string) => {
    if (!workspaceId) return;

    // Upload bytes browser-direct to the public `actors` bucket (bypasses Vercel's ~4.5MB body limit),
    // then record via a tiny JSON POST — the server downloads to make the cover and insert the row.
    const storage_path = await uploadActorImage(file, workspaceId);

    const res = await fetch('/api/user-actors', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ storage_path, name: name ?? null }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to save actor');
    }

    mutate();
  }, [workspaceId, mutate]);

  const deleteActor = useCallback(async (id: string) => {
    if (!data) return;

    mutate(
      { ...data, userActors: data.userActors.filter(a => a.id !== id) },
      false
    );

    try {
      await fetch(`/api/user-actors/${id}`, { method: 'DELETE' });
    } catch {
      mutate();
    }
  }, [data, mutate]);

  const renameActor = useCallback(async (id: string, name: string) => {
    if (!data) return;

    mutate(
      { ...data, userActors: data.userActors.map(a => a.id === id ? { ...a, name } : a) },
      false
    );

    try {
      await fetch(`/api/user-actors/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      });
    } catch {
      mutate();
    }
  }, [data, mutate]);

  const refresh = useCallback(() => mutate(), [mutate]);

  return {
    systemActors: data?.actors ?? [],
    userActors: data?.userActors ?? [],
    favoriteIds,
    isLoading,
    error,
    toggleFavorite,
    uploadActor,
    deleteActor,
    renameActor,
    isAdmin: data?.isAdmin ?? false,
    refresh,
  };
}
