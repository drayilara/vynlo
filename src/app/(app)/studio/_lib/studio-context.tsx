'use client';

import { createContext, useContext, useState, useEffect, useCallback, useMemo, type ReactNode } from 'react';

const MOBILE_QUERY = '(max-width: 500px)';

interface StudioContextValue {
  collapsed: boolean;
  setCollapsed: React.Dispatch<React.SetStateAction<boolean>>;
  toggleCollapsed: () => void;
  media: string;
  setMedia: (m: string) => void;
  hasMounted: boolean;
  isMobile: boolean;
  mobilePanel: 'create' | 'results';
  setMobilePanel: (p: 'create' | 'results') => void;
  drawerOpen: boolean;
  setDrawerOpen: React.Dispatch<React.SetStateAction<boolean>>;
}

const StudioContext = createContext<StudioContextValue | null>(null);

export function useStudio() {
  const ctx = useContext(StudioContext);
  if (!ctx) throw new Error('useStudio must be used within StudioProvider');
  return ctx;
}

export function StudioProvider({ children }: { children: ReactNode }) {
  const [hasMounted, setHasMounted] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [media, setMediaRaw] = useState('video');
  const [isMobile, setIsMobile] = useState(false);
  const [mobilePanel, setMobilePanel] = useState<'create' | 'results'>('create');
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    setHasMounted(true);
    try {
      const raw = localStorage.getItem('vynlo-shell-state');
      if (raw) {
        const s = JSON.parse(raw);
        // Always start with sidebar open — don't restore collapsed state
        if (s.media) setMediaRaw(s.media);
      }
    } catch { /* noop */ }
  }, []);

  // Track viewport width for mobile breakpoint
  useEffect(() => {
    const mql = window.matchMedia(MOBILE_QUERY);
    setIsMobile(mql.matches);
    const handler = (e: MediaQueryListEvent) => {
      setIsMobile(e.matches);
      if (!e.matches) setDrawerOpen(false); // close drawer when leaving mobile
    };
    mql.addEventListener('change', handler);
    return () => mql.removeEventListener('change', handler);
  }, []);

  // Persist collapsed & media
  useEffect(() => {
    if (!hasMounted) return;
    try {
      const raw = localStorage.getItem('vynlo-shell-state');
      const prev = raw ? JSON.parse(raw) : {};
      localStorage.setItem('vynlo-shell-state', JSON.stringify({ ...prev, collapsed, media }));
    } catch { /* noop */ }
  }, [collapsed, media, hasMounted]);

  const toggleCollapsed = useCallback(() => setCollapsed(v => !v), []);

  const setMedia = useCallback((m: string) => {
    setMediaRaw(m);
  }, []);

  const value = useMemo(() => ({
    collapsed, setCollapsed, toggleCollapsed, media, setMedia, hasMounted,
    isMobile, mobilePanel, setMobilePanel, drawerOpen, setDrawerOpen,
  }), [collapsed, toggleCollapsed, media, setMedia, hasMounted, isMobile, mobilePanel, drawerOpen]);

  return (
    <StudioContext.Provider value={value}>
      {children}
    </StudioContext.Provider>
  );
}
