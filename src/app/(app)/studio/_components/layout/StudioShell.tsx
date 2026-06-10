'use client';

import { useRef, useEffect, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useStudio } from '@/app/(app)/studio/_lib/studio-context';
import { getWorkspacePrefix } from '@/lib/workspace/utils';
import { TopBar } from './TopBar';
import { SectionNav } from './SectionNav';
import { useBillingModal } from '@/lib/billing/use-billing-modal';
import { BuyCreditsModal } from '../billing/BuyCreditsModal';
import { TrialCountdownBar } from '../billing/TrialCountdownBar';

export function StudioShell({ children }: { children: ReactNode }) {
  const { collapsed, toggleCollapsed, media, setMedia, hasMounted, isMobile, setMobilePanel, drawerOpen, setDrawerOpen } = useStudio();
  const workspaceRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const router = useRouter();

  const routePrefix = getWorkspacePrefix(pathname);
  const billing = useBillingModal();

  // Lock body scroll when drawer is open — save/restore previous value
  useEffect(() => {
    if (drawerOpen) {
      const prev = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => { document.body.style.overflow = prev; };
    }
  }, [drawerOpen]);

  const bType = billing.billingState?.type;
  const showTrialBar = bType === 'trial_active' || bType === 'trial_locked';
  const trialData = showTrialBar && (bType === 'trial_active' || bType === 'trial_locked')
    ? billing.billingState!.trial : undefined;
  const showBuyCredits = bType === 'active' || bType === 'canceled' || bType === 'past_due';
  const billingStatus = showBuyCredits ? bType : undefined;
  const accessUntil = bType === 'canceled' && billing.billingState?.type === 'canceled'
    ? billing.billingState.sub.current_period_end
    : undefined;

  // Profile menu billing context: state label + the most relevant action
  const bs = billing.billingState;
  const planLabel =
    bs?.type === 'trial_active' ? (bs.trial.kind === 'free' ? 'Free trial' : 'Paid trial')
    : bs?.type === 'trial_locked' ? 'Trial ended'
    : bs?.type === 'active' || bs?.type === 'canceled' || bs?.type === 'past_due'
      ? bs.sub.plan.charAt(0).toUpperCase() + bs.sub.plan.slice(1)
      : null;
  const goActivate = () => {
    if (billing.workspaceId) router.push(`/workspace/${billing.workspaceId}/activate`);
  };
  const creditAction =
    bs?.type === 'trial_active'
      ? { label: bs.trial.kind === 'free' ? 'Upgrade' : 'Subscribe', onClick: goActivate }
      : bs?.type === 'trial_locked' || bs?.type === 'none' || bs?.type === 'revoked'
        ? { label: bs.type === 'trial_locked' ? 'Subscribe' : 'See plans', onClick: goActivate }
        : showBuyCredits
          ? { label: 'Buy credits', onClick: () => billing.openBuyCredits() }
          : null;

  // Derive section from pathname
  const section = (() => {
    if (pathname.endsWith('/home') || pathname === '/home') return 'home';
    if (pathname.endsWith('/uploads') || pathname === '/uploads') return 'uploads';
    if (pathname.includes('/projects') || pathname === '/projects') return 'projects';
    if (pathname.includes('/settings')) return 'settings';
    if (pathname.includes('/billing')) return 'billing';
    if (pathname.includes('/studio') || pathname === '/studio') return 'studio';
    return 'studio';
  })();

  const handleSection = (s: string) => {
    if (s === 'home') router.push(`${routePrefix}/home`);
    else if (s === 'uploads') router.push(`${routePrefix}/uploads`);
    else if (s === 'projects') router.push(`${routePrefix}/projects`);
    else if (s === 'settings') router.push(`${routePrefix}/settings`);
    else router.push(`${routePrefix}/studio`);
  };

  const handleMedia = (m: string) => {
    setMedia(m);
    if (isMobile) setMobilePanel('create');
    if (section !== 'studio') router.push(`${routePrefix}/studio`);
  };

  if (!hasMounted) {
    return (
      <div className="shell vynlo" style={{ height: '100vh', overflow: 'hidden' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }} />
      </div>
    );
  }

  return (
    <div className="shell vynlo" data-screen-label="Studio shell" data-trial-bar={showTrialBar || undefined} style={{ height: '100vh', overflow: 'hidden' }}>
      {showTrialBar && trialData && (
        <TrialCountdownBar
          status={bType === 'trial_active' ? 'active' : 'locked'}
          kind={trialData.kind}
          expiresAt={trialData.expires_at}
          credits={trialData.credits}
          workspaceId={billing.workspaceId}
        />
      )}
      <TopBar routePrefix={routePrefix} section={section} onDrawerOpen={() => setDrawerOpen(true)} />
      <div
        className="workspace"
        data-nav-collapsed={collapsed}
        ref={workspaceRef}
      >
        {!isMobile && (
          <SectionNav
            collapsed={collapsed}
            onToggle={toggleCollapsed}
            media={media}
            onMedia={handleMedia}
            section={section}
            onSection={handleSection}
            creditBalance={billing.balance}
            creditsLoading={billing.isLoading}
            planLabel={planLabel}
            creditAction={creditAction}
          />
        )}
        {children}
      </div>
      {isMobile && (
        <>
          <div
            className={`drawer-backdrop${drawerOpen ? ' drawer-backdrop--open' : ''}`}
            onClick={() => setDrawerOpen(false)}
          />
          <aside className={`drawer${drawerOpen ? ' drawer--open' : ''}`}>
            <SectionNav
              collapsed={false}
              showLogo
              onToggle={() => setDrawerOpen(false)}
              media={media}
              onMedia={(m) => { handleMedia(m); setDrawerOpen(false); }}
              section={section}
              onSection={(s) => { handleSection(s); setDrawerOpen(false); }}
              creditBalance={billing.balance}
              creditsLoading={billing.isLoading}
              planLabel={planLabel}
              creditAction={creditAction}
            />
          </aside>
        </>
      )}
      <BuyCreditsModal
        open={billing.modalState?.type === 'buy_credits'}
        onOpenChange={(open) => { if (!open) billing.close(); }}
        context="standalone"
        workspaceId={billing.workspaceId}
        billingStatus={billingStatus}
        accessUntil={accessUntil}
      />
    </div>
  );
}
