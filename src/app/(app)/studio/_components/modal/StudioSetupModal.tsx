'use client';

import type { ReactNode } from 'react';
import { Modal, ModalTitle } from '../ui/Modal';
import { Icon } from '../ui/Icon';

export type SetupPhase = 'script' | 'placing' | 'ready' | 'error';

interface StudioSetupModalProps {
  open: boolean;
  phase: SetupPhase;
  onRetry: () => void;
  onSkip: () => void;
}

type StepState = 'pending' | 'active' | 'done';

function StepIcon({ state }: { state: StepState }) {
  if (state === 'active') return <span className="vc-spinner" />;
  if (state === 'done') return <Icon name="check_circle" size={20} className="studio-setup__check" />;
  return <span className="studio-setup__dot" />;
}

/** Undismissable setup modal shown while the studio finishes an activation handoff. */
export function StudioSetupModal({ open, phase, onRetry, onSkip }: StudioSetupModalProps) {
  const ready = phase === 'ready';

  const steps: { label: ReactNode; state: StepState }[] = [
    {
      label: 'Writing your video script',
      state: phase === 'script' ? 'active' : 'done',
    },
    {
      label: 'Placing your starting frame',
      state: phase === 'script' ? 'pending' : phase === 'placing' ? 'active' : 'done',
    },
    {
      label: <>You hit <span className="studio-setup__chip">Generate</span></>,
      state: ready ? 'done' : 'pending',
    },
  ];

  return (
    <Modal open={open} onOpenChange={() => {}} width={420} preventDismiss>
      <div className="studio-setup">
        {phase === 'error' ? (
          <>
            <Icon name="error" size={40} className="studio-setup__error-icon" />
            <ModalTitle className="vc-modal__title">We couldn&apos;t finish your setup</ModalTitle>
            <p className="studio-setup__sub">Something went wrong while writing your script.</p>
            <button type="button" className="activation__btn-next studio-setup__retry" onClick={onRetry}>
              Try again
            </button>
            <button type="button" className="studio-setup__skip" onClick={onSkip}>
              Skip setup — take me to the studio
            </button>
          </>
        ) : (
          <>
            <div className="studio-setup__heading" key={ready ? 'ready' : 'prep'}>
              <ModalTitle className="vc-modal__title">
                {ready ? 'All set — your turn' : 'Setting up your video'}
              </ModalTitle>
              <p className="studio-setup__sub">
                {ready ? (
                  <>Hit <strong>Generate</strong> to make your video.</>
                ) : (
                  <>We&apos;re placing everything for you. One click left when we&apos;re done.</>
                )}
              </p>
            </div>
            <div className="studio-setup__steps">
              {steps.map((step, i) => (
                <div key={i} className="studio-setup__step" data-state={step.state}>
                  <span className="studio-setup__step-icon"><StepIcon state={step.state} /></span>
                  <span>{step.label}</span>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
