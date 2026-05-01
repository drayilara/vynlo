'use client';

import { useState, useEffect } from 'react';
import useSWR, { mutate as globalMutate } from 'swr';
import { getWorkspaceId } from './workspace';

const fetcher = (url: string) => fetch(url).then(r => r.json());

function walletKey(wsId: string) {
  return `/api/wallet?workspace_id=${wsId}`;
}

/**
 * Revalidates the wallet cache without subscribing to wallet state.
 * Use this in components that only need to trigger a refresh (e.g. after a refund)
 * without re-rendering on every balance change.
 */
export async function refreshWalletCache() {
  try {
    const wsId = await getWorkspaceId();
    await globalMutate(walletKey(wsId));
  } catch {
    // Not authenticated — ignore
  }
}

export function useWallet() {
  const [workspaceId, setWorkspaceId] = useState<string | null>(null);

  useEffect(() => {
    getWorkspaceId().then(setWorkspaceId).catch(() => {});
  }, []);

  const { data, mutate, isLoading } = useSWR(
    workspaceId ? walletKey(workspaceId) : null,
    fetcher,
    { refreshInterval: 10_000 },
  );

  return {
    balance: (data?.balance as number) ?? 0,
    reserved: (data?.reserved as number) ?? 0,
    available: (data?.available as number) ?? 0,
    isLoading,
    /** Call after job submission to refresh balance immediately */
    refresh: mutate,
  };
}
