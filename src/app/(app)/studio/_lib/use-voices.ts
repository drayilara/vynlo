'use client';

import { useState, useCallback, useRef, useEffect } from 'react';

export interface SharedVoice {
  voice_id: string;
  name: string;
  description: string | null;
  gender: string | null;
  age: string | null;
  accent: string | null;
  language: string | null;
  use_case: string | null;
  category: string | null;
  preview_url: string | null;
  image_url: string | null;
  cloned_by_count: number;
}

export interface VoiceFilters {
  search: string;
  language: string;
  accent: string;
  gender: string;
  age: string;
  category: string;
  use_cases: string;
}

interface VoicesState {
  voices: SharedVoice[];
  isLoading: boolean;
  isLoadingMore: boolean;
  error: string | null;
  hasMore: boolean;
  totalCount: number;
  page: number;
}

const PAGE_SIZE = 30;

function buildUrl(filters: VoiceFilters, page: number): string {
  const params = new URLSearchParams();
  params.set('page_size', String(PAGE_SIZE));
  params.set('page', String(page));
  if (filters.search) params.set('search', filters.search);
  if (filters.language) params.set('language', filters.language);
  if (filters.accent) params.set('accent', filters.accent);
  if (filters.gender) params.set('gender', filters.gender);
  if (filters.age) params.set('age', filters.age);
  if (filters.category) params.set('category', filters.category);
  if (filters.use_cases) params.set('use_cases', filters.use_cases);
  return `/api/elevenlabs/voices?${params.toString()}`;
}

export const DEFAULT_FILTERS: VoiceFilters = {
  search: '',
  language: 'en',
  accent: '',
  gender: '',
  age: '',
  category: '',
  use_cases: '',
};

export const EMPTY_FILTERS: VoiceFilters = {
  search: '',
  language: '',
  accent: '',
  gender: '',
  age: '',
  category: '',
  use_cases: '',
};

export function useVoices() {
  const [filters, setFilters] = useState<VoiceFilters>(DEFAULT_FILTERS);
  const [state, setState] = useState<VoicesState>({
    voices: [],
    isLoading: false,
    isLoadingMore: false,
    error: null,
    hasMore: false,
    totalCount: 0,
    page: 0,
  });

  const abortRef = useRef<AbortController | null>(null);
  const fetchedRef = useRef(false);

  const fetchVoices = useCallback(async (f: VoiceFilters, page: number, append: boolean) => {
    if (abortRef.current) abortRef.current.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setState(s => ({
      ...s,
      isLoading: !append,
      isLoadingMore: append,
      error: null,
    }));

    try {
      const res = await fetch(buildUrl(f, page), { signal: controller.signal });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Failed to fetch' }));
        setState(s => ({ ...s, isLoading: false, isLoadingMore: false, error: err.error }));
        return;
      }

      const data = await res.json();
      setState(s => ({
        voices: append ? [...s.voices, ...data.voices] : data.voices,
        isLoading: false,
        isLoadingMore: false,
        error: null,
        hasMore: data.has_more,
        totalCount: data.total_count,
        page,
      }));
    } catch (err: any) {
      if (err?.name === 'AbortError') return;
      setState(s => ({ ...s, isLoading: false, isLoadingMore: false, error: 'Failed to fetch voices' }));
    }
  }, []);

  // Initial fetch + refetch when filters change
  useEffect(() => {
    fetchVoices(filters, 0, false);
    return () => { if (abortRef.current) abortRef.current.abort(); };
  }, [filters, fetchVoices]);

  const loadMore = useCallback(() => {
    if (state.isLoadingMore || !state.hasMore) return;
    fetchVoices(filters, state.page + 1, true);
  }, [filters, state.page, state.hasMore, state.isLoadingMore, fetchVoices]);

  const updateFilter = useCallback((key: keyof VoiceFilters, value: string) => {
    setFilters(f => ({ ...f, [key]: value }));
  }, []);

  const clearFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
  }, []);

  const hasActiveFilters = Object.values(filters).some(v => v !== '');

  return {
    ...state,
    filters,
    updateFilter,
    clearFilters,
    setFilters,
    loadMore,
    hasActiveFilters,
  };
}
