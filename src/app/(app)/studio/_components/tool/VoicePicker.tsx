'use client';

import { useState, useRef, useCallback, useEffect, useImperativeHandle, forwardRef, useMemo } from 'react';
import type { Ref } from 'react';
import { useVoices, type SharedVoice, type VoiceFilters } from '@/app/(app)/studio/_lib/use-voices';
import { Icon } from '../ui/Icon';

export interface VoicePickerHandle {
  open: () => void;
}

interface VoicePickerProps {
  value: string | null;
  onChange: (voiceId: string, voiceName?: string) => void;
}

const GENDERS = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'neutral', label: 'Neutral' },
];

const AGES = [
  { value: 'young', label: 'Young' },
  { value: 'middle_aged', label: 'Middle aged' },
  { value: 'old', label: 'Old' },
];

export const VoicePicker = forwardRef(function VoicePicker({ value, onChange }: VoicePickerProps, ref: Ref<VoicePickerHandle>) {
  const [open, setOpen] = useState(false);

  useImperativeHandle(ref, () => ({ open: () => setOpen(true) }), []);
  const [openFilter, setOpenFilter] = useState<string | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  const {
    voices, isLoading, isLoadingMore, hasMore, totalCount,
    filters, updateFilter, clearFilters, hasActiveFilters, loadMore,
  } = useVoices();

  // Deduplicate — API can return the same voice_id across pages
  const uniqueVoices = useMemo(() => {
    const seen = new Set<string>();
    return voices.filter(v => {
      if (seen.has(v.voice_id)) return false;
      seen.add(v.voice_id);
      return true;
    });
  }, [voices]);

  const selectedVoice = uniqueVoices.find(v => v.voice_id === value);

  // Close dropdown on outside click
  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
        setOpenFilter(null);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  useEffect(() => () => {
    if (audioRef.current) { audioRef.current.pause(); audioRef.current = null; }
  }, []);

  const handlePreview = useCallback((e: React.SyntheticEvent, voice: SharedVoice) => {
    e.stopPropagation();
    if (!voice.preview_url) return;

    if (playingId === voice.voice_id) {
      audioRef.current?.pause();
      audioRef.current = null;
      setPlayingId(null);
      return;
    }

    if (audioRef.current) { audioRef.current.pause(); }
    const a = new Audio(voice.preview_url);
    audioRef.current = a;
    a.onended = () => { setPlayingId(null); audioRef.current = null; };
    a.play().catch(() => setPlayingId(null));
    setPlayingId(voice.voice_id);
  }, [playingId]);

  const handleSelect = useCallback((voice: SharedVoice) => {
    onChange(voice.voice_id, voice.name);
    setOpen(false);
    setOpenFilter(null);
  }, [onChange]);

  const handleScroll = useCallback(() => {
    const el = listRef.current;
    if (!el || isLoadingMore || !hasMore) return;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 80) {
      loadMore();
    }
  }, [isLoadingMore, hasMore, loadMore]);

  const toggleFilter = useCallback((key: string) => {
    setOpenFilter(prev => prev === key ? null : key);
  }, []);

  const selectFilter = useCallback((key: keyof VoiceFilters, val: string) => {
    updateFilter(key, val);
    setOpenFilter(null);
  }, [updateFilter]);

  const clearFilter = useCallback((key: keyof VoiceFilters) => {
    updateFilter(key, '');
    setOpenFilter(null);
  }, [updateFilter]);

  return (
    <div className="vp-root" ref={rootRef}>
      {/* Trigger */}
      <button className="vp-trigger" type="button" onClick={() => setOpen(!open)}>
        <Icon name="record_voice_over" />
        <span className="vp-trigger__value">
          {selectedVoice ? selectedVoice.name : value ? 'Selected' : 'Select a voice'}
        </span>
        <Icon name={open ? 'expand_less' : 'expand_more'} />
      </button>

      {/* Dropdown */}
      {open && (
        <div className="vp-dropdown">
          {/* Search */}
          <div className="vp__search-wrap">
            <Icon name="search" />
            <input
              className="vp__search"
              type="text"
              placeholder="Search by language, accent, country, and more"
              value={filters.search}
              onChange={(e) => updateFilter('search', e.target.value)}
              autoFocus
            />
            {filters.search && (
              <button className="vp__search-clear" type="button" onClick={() => updateFilter('search', '')}>
                <Icon name="close" />
              </button>
            )}
          </div>

          {/* Filter chips */}
          <div className="vp__filters">
            {/* Gender */}
            <div className="vp__filter-wrap">
              <button
                className="vp__filter-chip"
                data-active={!!filters.gender}
                type="button"
                onClick={() => toggleFilter('gender')}
              >
                <span>+ {filters.gender ? filters.gender.charAt(0).toUpperCase() + filters.gender.slice(1) : 'Gender'}</span>
              </button>
              {openFilter === 'gender' && (
                <div className="vp__filter-dropdown">
                  {filters.gender && (
                    <button className="vp__filter-opt vp__filter-opt--clear" type="button" onClick={() => clearFilter('gender')}>Clear</button>
                  )}
                  {GENDERS.map(opt => (
                    <button key={opt.value} className="vp__filter-opt" data-selected={filters.gender === opt.value} type="button" onClick={() => selectFilter('gender', opt.value)}>
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Age */}
            <div className="vp__filter-wrap">
              <button
                className="vp__filter-chip"
                data-active={!!filters.age}
                type="button"
                onClick={() => toggleFilter('age')}
              >
                <span>+ {filters.age ? (AGES.find(a => a.value === filters.age)?.label || filters.age) : 'Age'}</span>
              </button>
              {openFilter === 'age' && (
                <div className="vp__filter-dropdown">
                  {filters.age && (
                    <button className="vp__filter-opt vp__filter-opt--clear" type="button" onClick={() => clearFilter('age')}>Clear</button>
                  )}
                  {AGES.map(opt => (
                    <button key={opt.value} className="vp__filter-opt" data-selected={filters.age === opt.value} type="button" onClick={() => selectFilter('age', opt.value)}>
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {hasActiveFilters && (
              <button className="vp__filter-chip vp__filter-chip--clear" type="button" onClick={clearFilters}>
                <Icon name="filter_list_off" />
              </button>
            )}
          </div>

          {/* Voice list */}
          <div className="vp__list" ref={listRef} onScroll={handleScroll}>
            {isLoading ? (
              <div className="vp__loading">
                <span className="vc-spinner" />
                <span>Loading voices...</span>
              </div>
            ) : uniqueVoices.length === 0 ? (
              <div className="vp__empty">
                <Icon name="search_off" />
                <span>No voices found</span>
                {hasActiveFilters && (
                  <button className="acm__text-btn" type="button" onClick={clearFilters}>Clear filters</button>
                )}
              </div>
            ) : (
              <>
                <div className="vp__count">
                  {totalCount > 0 ? `${totalCount.toLocaleString()} voices` : `${voices.length} voices`}
                  {' \u00B7 tap'} <Icon name="play_arrow" /> to preview
                </div>
                {uniqueVoices.map(voice => (
                  <button
                    key={voice.voice_id}
                    className="vp__voice"
                    data-selected={value === voice.voice_id}
                    type="button"
                    onClick={() => handleSelect(voice)}
                  >
                    <div className="vp__voice-info">
                      <span className="vp__voice-name">{voice.name}</span>
                      <span className="vp__voice-desc">
                        {[voice.gender, voice.accent, voice.age].filter(Boolean).join('  ') || voice.language || 'Voice'}
                      </span>
                    </div>
                    {voice.preview_url && (
                      <div
                        role="button"
                        tabIndex={0}
                        className="vp__voice-preview"
                        data-playing={playingId === voice.voice_id}
                        onClick={(e) => handlePreview(e, voice)}
                        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handlePreview(e, voice); } }}
                      >
                        <Icon name={playingId === voice.voice_id ? 'stop' : 'play_arrow'} />
                        <span>Preview</span>
                      </div>
                    )}
                  </button>
                ))}
                {isLoadingMore && (
                  <div className="vp__loading vp__loading--more">
                    <span className="vc-spinner" />
                  </div>
                )}
                {hasMore && !isLoadingMore && (
                  <button className="vp__load-more" type="button" onClick={loadMore}>
                    Load more voices
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
});
