'use client';

import { useState, useCallback } from 'react';
import { MEDIA_TABS } from '@/app/(app)/studio/_lib/data';
import { TbLayoutSidebarFilled, TbLayoutSidebarRightFilled } from 'react-icons/tb';
import { Icon } from '@/app/(app)/studio/_components/ui/Icon';
import { useAuth } from '@/lib/auth/AuthProvider';

interface SectionNavProps {
  collapsed: boolean;
  onToggle: () => void;
  media: string;
  onMedia: (m: string) => void;
  creditBalance?: number;
  creditsLoading?: boolean;
  planLabel?: string | null;
  creditAction?: { label: string; onClick: () => void } | null;
  section: string;
  onSection: (s: string) => void;
  showLogo?: boolean;
}

export function SectionNav({
  collapsed,
  onToggle,
  media,
  onMedia,
  creditBalance,
  creditsLoading,
  planLabel,
  creditAction,
  section,
  onSection,
  showLogo,
}: SectionNavProps) {
  const { user, signOut } = useAuth();

  const [studioOpen, setStudioOpen] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [tip, setTip] = useState<{ label: string; top: number; left: number } | null>(null);

  const showTip = useCallback((e: React.MouseEvent, label: string) => {
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    setTip({ label, top: rect.top + rect.height / 2, left: rect.right + 10 });
  }, []);

  const hideTip = useCallback(() => setTip(null), []);

  return (
    <aside className="nav">
      <div className="nav__top">
        {showLogo && (
          <span className="topbar__logo" aria-hidden="true">
            V<span className="y">y</span>nlo
          </span>
        )}
        <button
          className="nav__toggle"
          onClick={onToggle}
          type="button"
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed
            ? <TbLayoutSidebarRightFilled size={20} color="var(--text-secondary)" />
            : <TbLayoutSidebarFilled size={20} color="var(--text-secondary)" />
          }
        </button>
      </div>

      <div className="nav__body">
        <div>
          {!collapsed && <div className="nav__group-label">Main</div>}
          <button
            className="nav__item"
            data-active={section === 'home'}
            onClick={() => onSection && onSection('home')}
            type="button"
            onMouseEnter={collapsed ? (e) => showTip(e, 'Home') : undefined}
            onMouseLeave={collapsed ? hideTip : undefined}
          >
            <Icon name="home" />
            <span className="nav__item-label">Home</span>
          </button>
          <div className="nav__studio-wrap">
            <button
              className="nav__item nav__item--studio"
              data-active={section === 'studio'}
              onClick={() => {
                onSection && onSection('studio');
                setStudioOpen(true);
              }}
              type="button"
            >
              <Icon name="auto_awesome" />
              <span className="nav__item-label">Studio</span>
              {!collapsed && (
                <span
                  className="nav__chevron"
                  data-open={section === 'studio' && studioOpen}
                  onClick={(e) => { e.stopPropagation(); setStudioOpen(o => !o); }}
                >
                  <Icon name="chevron_right" />
                </span>
              )}
            </button>
            {!collapsed && section === 'studio' && studioOpen && (
              <div className="nav__sub">
                {MEDIA_TABS.map((t) => (
                  <button
                    key={t.id}
                    className="nav__subitem"
                    data-active={media === t.id}
                    onClick={() => onMedia(t.id)}
                    type="button"
                  >
                    <Icon name={t.icon} />
                    <span>{t.label}</span>
                  </button>
                ))}
              </div>
            )}
            {collapsed && (
              <div className="nav__flyout">
                <div className="nav__flyout__label">Studio</div>
                <div className="nav__flyout__grid">
                  {MEDIA_TABS.map((t) => (
                    <button
                      key={t.id}
                      className="nav__flyout__card"
                      data-active={media === t.id}
                      onClick={() => onMedia(t.id)}
                      type="button"
                    >
                      <Icon name={t.icon} />
                      <span className="nav__flyout__card__t">{t.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="nav__group">
          {!collapsed && <div className="nav__group-label">Media</div>}
          <button
            className="nav__item"
            data-active={section === 'uploads'}
            onClick={() => onSection && onSection('uploads')}
            type="button"
            onMouseEnter={collapsed ? (e) => showTip(e, 'My Uploads') : undefined}
            onMouseLeave={collapsed ? hideTip : undefined}
          >
            <Icon name="cloud_upload" />
            <span className="nav__item-label">My Uploads</span>
          </button>
          <button
            className="nav__item"
            data-active={section === 'projects'}
            onClick={() => onSection && onSection('projects')}
            type="button"
            onMouseEnter={collapsed ? (e) => showTip(e, 'Projects') : undefined}
            onMouseLeave={collapsed ? hideTip : undefined}
          >
            <Icon name="folder" />
            <span className="nav__item-label">Projects</span>
          </button>
        </div>
      </div>

      <div className="nav__bottom">
        <div className="nav__profile-wrap">
          {menuOpen && (
            <>
              <div className="nav__menu-backdrop" onClick={() => setMenuOpen(false)} />
              <div className="nav__menu">
                <div className="nav__menu-header">
                  <span className="nav__menu-avatar">
                    {(user?.user_metadata?.full_name ?? user?.email)
                      ? (user?.user_metadata?.full_name ?? user?.email ?? '').slice(0, 2).toUpperCase()
                      : <span className="material-symbols-outlined" style={{ fontSize: 16 }}>person</span>}
                  </span>
                  <div className="nav__menu-id">
                    <span className="nav__menu-name">
                      {user?.user_metadata?.full_name ?? user?.user_metadata?.name ?? user?.email?.split('@')[0] ?? 'Guest'}
                    </span>
                    {user?.email && <span className="nav__menu-email">{user.email}</span>}
                  </div>
                </div>
                <div className="nav__menu-divider" />
                <div className="nav__menu-balance">
                  <div className="nav__menu-balance-row">
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <Icon name="credits" size={14} />
                      Credits
                    </span>
                    <span>{creditsLoading ? '—' : (creditBalance ?? 0).toLocaleString()}</span>
                  </div>
                  {(planLabel || creditAction) && (
                    <div className="nav__menu-plan-row">
                      <span>{planLabel}</span>
                      {creditAction && (
                        <button
                          type="button"
                          className="nav__menu-action"
                          onClick={() => { setMenuOpen(false); creditAction.onClick(); }}
                        >
                          {creditAction.label}
                        </button>
                      )}
                    </div>
                  )}
                </div>
                <div className="nav__menu-divider" />
                <button
                  className="nav__menu-item"
                  type="button"
                  onClick={() => { setMenuOpen(false); onSection('settings'); }}
                >
                  <Icon name="settings" />
                  <span>Settings</span>
                </button>
                {user ? (
                  <button
                    className="nav__menu-item nav__menu-item--danger"
                    type="button"
                    onClick={() => { setMenuOpen(false); signOut(); }}
                  >
                    <Icon name="logout" />
                    <span>Log out</span>
                  </button>
                ) : null}
              </div>
            </>
          )}
          <button
            className="nav__profile"
            type="button"
            onClick={() => setMenuOpen(o => !o)}
            onMouseEnter={collapsed ? (e) => showTip(e, 'Account') : undefined}
            onMouseLeave={collapsed ? hideTip : undefined}
          >
            <span className="nav__avatar">
              {(user?.user_metadata?.full_name ?? user?.email)
                ? (user?.user_metadata?.full_name ?? user?.email ?? '').slice(0, 2).toUpperCase()
                : <span className="material-symbols-outlined" style={{ fontSize: '16px', marginLeft: 0 }}>person</span>}
            </span>
            <span className="nav__item-label">
              {user?.user_metadata?.full_name ?? user?.user_metadata?.name ?? user?.email ?? 'Guest'}
            </span>
            {!collapsed && <Icon name="more_horiz" />}
          </button>
        </div>
      </div>

      {tip && (
        <div
          className="nav__tooltip"
          role="tooltip"
          style={{ top: tip.top, left: tip.left }}
        >
          {tip.label}
        </div>
      )}
    </aside>
  );
}
