import React from 'react';

// Tiny app-wide favorites store.
// - favorite(id) / unfavorite(id) / toggleFavorite(id)
// - isFavorite(id) — sync read
// - useFavorite(id) — returns [bool, toggle] and re-renders on change
// - useFavoritesCount() — returns count, re-renders on change
//
// Ids are the asset's canonical id (HistoryItem uses _id = "<day>::<i>",
// uploads use u.id, project assets use p.id + '-' + i, etc).

const __favs = new Set<string>();
const __listeners = new Set<() => void>();
const __notify = () => __listeners.forEach((fn) => { try { fn(); } catch { /* noop */ } });

export const favorite = (id: string) => { if (!id) return; __favs.add(id); __notify(); };
export const unfavorite = (id: string) => { if (!id) return; __favs.delete(id); __notify(); };
export const toggleFavorite = (id: string) => {
  if (!id) return;
  if (__favs.has(id)) __favs.delete(id);
  else __favs.add(id);
  __notify();
};
export const isFavorite = (id: string) => !!id && __favs.has(id);
export const getFavorites = () => new Set(__favs);

// Seed a few demo favorites so the Favorites filter has something to show on load.
export const seedFavorites = (ids?: string[]) => {
  if (__favs.size > 0) return;
  (ids || []).forEach((id) => __favs.add(id));
  __notify();
};

// Snapshot functions for useSyncExternalStore
const subscribe = (cb: () => void) => {
  __listeners.add(cb);
  return () => { __listeners.delete(cb); };
};

export const useFavorite = (id: string): [boolean, () => void] => {
  const fav = React.useSyncExternalStore(
    subscribe,
    () => isFavorite(id),
    () => isFavorite(id),
  );
  return [fav, () => toggleFavorite(id)];
};

export const useFavoritesCount = (): number => {
  return React.useSyncExternalStore(
    subscribe,
    () => __favs.size,
    () => __favs.size,
  );
};

// Seed demo favorites so the Favorites filter shows something on first load.
seedFavorites(['Today::0', 'Today::3', 'Yesterday::1', 'u2', 'u5']);
