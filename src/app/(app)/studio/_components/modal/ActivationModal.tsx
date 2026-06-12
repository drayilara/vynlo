'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { toast } from 'sonner';
import { Modal, ModalTitle } from '../ui/Modal';
import { Icon } from '../ui/Icon';
import * as VisuallyHidden from '@radix-ui/react-visually-hidden';
import { StepUpload, type StepUploadHandle } from './activation/StepUpload';
import { StepActor } from './activation/StepActor';
import { StepScript, INITIAL_SCRIPT } from './activation/StepScript';
import { StepGenerate } from './activation/StepGenerate';
import { ActorPickerModal } from './ActorPickerModal';
import { useActors } from '@/app/(app)/studio/_lib/use-actors';
import { useSubmitJob, useActiveJobs, JobSubmitError } from '@/app/(app)/studio/_lib/use-jobs';
import { useBillingModal } from '@/lib/billing/use-billing-modal';
import { UnlockVideoModal } from '../billing/UnlockVideoModal';
import { FreeCreditsExhaustedModal } from '../billing/FreeCreditsExhaustedModal';
import { writeHandoff } from '@/lib/activation/handoff';
import type { AssetPayload } from '@/app/(app)/studio/_lib/types';
import type { Vendor, ResultType } from '@/lib/job-engine/types';

type Step = 1 | 2 | 3 | 4 | 5;

const COMPOSE_PHRASES = [
  'Studying your product...',
  'Matching it to your creator...',
  'Drafting the hook...',
  'Polishing the wording...',
];

interface ActivationModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onComplete: (selectedImage?: string) => void;
}

function getInitialState() {
  return {
    step: 1 as Step,
    productImage: null as AssetPayload | null,
    productPublicUrl: null as string | null,
    uploading: false,
    selectedActor: null as { id: string; image_url: string; name: string | null } | null,
    script: INITIAL_SCRIPT,
    scriptLoading: false,
    generatedImages: [] as { cover: string; result: string }[],
    selectedImage: null as { cover: string; result: string } | null,
    generatingImages: false,
    pendingJobIds: [] as string[],
    productName: '',
  };
}

export function ActivationModal({ open, onOpenChange, onComplete }: ActivationModalProps) {
  const [state, setState] = useState(getInitialState);
  const [fullPickerOpen, setFullPickerOpen] = useState(false);
  const [unlockOpen, setUnlockOpen] = useState(false);
  const [exhaustedOpen, setExhaustedOpen] = useState(false);
  const { trialKind, workspaceId } = useBillingModal();
  const { systemActors, userActors, favoriteIds, toggleFavorite, uploadActor, deleteActor, renameActor } = useActors();
  const uploadPromiseRef = useRef<Promise<string> | null>(null);
  const scriptAbortRef = useRef<AbortController | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;
  const prevPendingRef = useRef(0);

  // Step-transition direction (guarded render-time ref: dir only changes when
  // the step does, so re-renders never flip data-dir and restart the animation)
  const prevStepRef = useRef<Step>(1);
  const dirRef = useRef<'fwd' | 'back'>('fwd');
  if (prevStepRef.current !== state.step) {
    dirRef.current = state.step > prevStepRef.current ? 'fwd' : 'back';
    prevStepRef.current = state.step;
  }

  const [scriptVersion, setScriptVersion] = useState(0);
  const [phraseIdx, setPhraseIdx] = useState(0);
  useEffect(() => {
    if (!state.scriptLoading) { setPhraseIdx(0); return; }
    const t = setInterval(() => setPhraseIdx(i => (i + 1) % COMPOSE_PHRASES.length), 2500);
    return () => clearInterval(t);
  }, [state.scriptLoading]);

  const { submitJob } = useSubmitJob();
  const { activeJobs, track } = useActiveJobs();

  // Watch activeJobs for completed image jobs (pure updater — no side effects)
  useEffect(() => {
    setState(prev => {
      if (prev.pendingJobIds.length === 0) return prev;

      const newImages: { cover: string; result: string }[] = [];
      const knownResults = new Set(prev.generatedImages.map(img => img.result));

      for (const job of activeJobs) {
        if (
          job.status === 'succeeded' &&
          prev.pendingJobIds.includes(job.id) &&
          job.result_urls?.[0] &&
          !knownResults.has(job.result_urls[0])
        ) {
          newImages.push({
            cover: job.cover_urls?.[0] || job.result_urls[0],
            result: job.result_urls[0],
          });
        }
      }
      if (newImages.length === 0) return prev;

      const updatedImages = [...prev.generatedImages, ...newImages];
      const remaining = prev.pendingJobIds.filter(
        id => !activeJobs.find(j => j.id === id && (j.status === 'succeeded' || j.status === 'failed')),
      );

      return {
        ...prev,
        generatedImages: updatedImages,
        pendingJobIds: remaining,
        generatingImages: remaining.length > 0,
      };
    });
  }, [activeJobs]);

  // Toast when all pending images complete (separate from setState to keep updater pure)
  useEffect(() => {
    if (prevPendingRef.current > 0 && state.pendingJobIds.length === 0 && state.generatedImages.length > 0) {
      toast.success('Images ready');
    }
    prevPendingRef.current = state.pendingJobIds.length;
  }, [state.pendingJobIds.length, state.generatedImages.length]);

  const patch = useCallback(<K extends keyof ReturnType<typeof getInitialState>>(
    key: K,
    value: ReturnType<typeof getInitialState>[K],
  ) => {
    setState(s => ({ ...s, [key]: value }));
  }, []);

  const [showCloseConfirm, setShowCloseConfirm] = useState(false);

  const stepUploadRef = useRef<StepUploadHandle>(null);
  const productPickingRef = useRef(false);
  const [productPicking, setProductPicking] = useState(false);
  const handlePickingChange = useCallback((picking: boolean) => {
    productPickingRef.current = picking;
    setProductPicking(picking);
  }, []);

  const closeAndReset = useCallback(() => {
    const src = stateRef.current.productImage?.src;
    if (src && src.startsWith('blob:')) URL.revokeObjectURL(src);
    setState(getInitialState());
    uploadPromiseRef.current = null;
    scriptAbortRef.current?.abort();
    prevStepRef.current = 1;
    dirRef.current = 'fwd';
    setShowCloseConfirm(false);
    onOpenChange(false);
  }, [onOpenChange]);

  const handleOpenChange = useCallback((o: boolean) => {
    if (!o) {
      closeAndReset();
    } else {
      onOpenChange(o);
    }
  }, [onOpenChange, closeAndReset]);

  /** X button: close instantly when there's nothing to lose, else toggle the confirm. */
  const requestClose = useCallback(() => {
    if (stateRef.current.step === 1 && !stateRef.current.productImage) {
      closeAndReset();
      return;
    }
    setShowCloseConfirm(s => !s);
  }, [closeAndReset]);

  /** Escape: peel back the innermost layer first — link row, then picking, then the close flow. */
  const handleEscapeClose = useCallback(() => {
    // Radix's Escape fires before the link row's own handler — let it close
    // just the paste-a-link row instead of the whole modal.
    if (document.activeElement?.closest('.upload__url-row')) return;
    if (productPickingRef.current) {
      stepUploadRef.current?.exitPicking();
      return;
    }
    requestClose();
  }, [requestClose]);

  const handleProductChange = useCallback((v: AssetPayload | null) => {
    patch('productImage', v);
    if (!v) {
      uploadPromiseRef.current = null;
      setState(s => ({ ...s, productPublicUrl: null, uploading: false }));
    }
  }, [patch]);

  const handleUploadStart = useCallback((promise: Promise<string>) => {
    uploadPromiseRef.current = promise;
    setState(s => ({ ...s, uploading: true }));
    promise
      .then(url => {
        // Only store if this promise is still the current one (user didn't clear & re-drop)
        if (uploadPromiseRef.current === promise) {
          setState(s => ({
            ...s,
            productPublicUrl: url,
            uploading: false,
            // Swap preview src to public URL so it survives step navigation
            productImage: s.productImage
              ? { ...s.productImage, src: url }
              : s.productImage,
          }));
        }
      })
      .catch(() => {
        if (uploadPromiseRef.current === promise) {
          setState(s => ({ ...s, uploading: false }));
        }
      });
  }, []);

  const handleActorChange = useCallback((v: { id: string; image_url: string; name: string | null }) => {
    patch('selectedActor', v);
  }, [patch]);

  const handleScriptChange = useCallback((v: string) => {
    patch('script', v);
  }, [patch]);

  const handleImageChange = useCallback((v: { cover: string; result: string }) => {
    patch('selectedImage', v);
  }, [patch]);



  const handleProductNameChange = useCallback((v: string) => {
    patch('productName', v);
  }, [patch]);

  /** Prefill the product name from a pasted product page's title — never clobber user input. */
  const handleProductTitle = useCallback((title: string) => {
    setState(s => (s.productName ? s : { ...s, productName: title.slice(0, 80) }));
  }, []);

  const handleOpenFullPicker = useCallback(() => {
    setFullPickerOpen(true);
  }, []);

  /** Fetch image script from API. Aborts any in-flight request to prevent race conditions. */
  const fetchImageScript = useCallback(async (productUrl: string, actorUrl: string, stayOnStep = false) => {
    scriptAbortRef.current?.abort();
    const controller = new AbortController();
    scriptAbortRef.current = controller;

    setState(s => ({ ...s, scriptLoading: true }));
    try {
      const res = await fetch('/api/activation/image-script', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productImageUrl: productUrl, actorImageUrl: actorUrl }),
        signal: controller.signal,
      });
      if (!res.ok) throw new Error('Script generation failed');
      const { script } = await res.json();
      setState(s => ({
        ...s,
        script,
        scriptLoading: false,
        ...(stayOnStep ? {} : { step: 3 as Step }),
      }));
      setScriptVersion(v => v + 1);
      toast.success('Script ready');
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      toast.error('Failed to generate script — please try again');
      setState(s => ({ ...s, scriptLoading: false }));
    }
  }, []);

  const handleFullPickerSelect = useCallback((actor: { id: string; image_url: string; name: string | null }) => {
    setState(s => ({ ...s, selectedActor: actor }));
    setFullPickerOpen(false);
    const productUrl = stateRef.current.productPublicUrl;
    if (productUrl) {
      fetchImageScript(productUrl, actor.image_url);
    }
  }, [fetchImageScript]);

  /* ── Navigation ── */
  const canProceed = (): boolean => {
    switch (state.step) {
      case 1: return !!state.productImage;
      case 2: return !!state.selectedActor;
      case 3: return state.script.trim().length > 0;
      case 4: return !!state.selectedImage;
      case 5: return true;
      default: return false;
    }
  };

  const submitImageJobs = useCallback(async () => {
    const { productPublicUrl, selectedActor, script } = stateRef.current;
    if (!productPublicUrl || !selectedActor) return;
    setState(s => ({ ...s, generatingImages: true }));

    const jobPayload = {
      tool: 'image.remix',
      model_id: 'nano-banana-2',
      vendor: 'kie' as Vendor,
      prompt: script,
      payload: {
        model: 'nano-banana-2',
        input: {
          prompt: script,
          image_input: [productPublicUrl, selectedActor.image_url],
          aspect_ratio: '9:16',
          resolution: '2K',
          output_format: 'png',
        },
      },
      result_type: 'image' as ResultType,
      credit_cost: 3,
    };

    try {
      const results = await Promise.all([
        submitJob(jobPayload),
        submitJob(jobPayload),
        submitJob(jobPayload),
      ]);
      const ids = results.map(r => r.id);
      setState(s => ({ ...s, pendingJobIds: [...s.pendingJobIds, ...ids] }));
      for (const id of ids) track(id);
    } catch (err) {
      if (err instanceof JobSubmitError && err.status === 402) {
        setExhaustedOpen(true);
      } else {
        const msg = err instanceof Error ? err.message : 'Failed to submit jobs';
        toast.error(msg);
      }
      setState(s => ({ ...s, generatingImages: false }));
    }
  }, [submitJob, track]);

  const goNext = async () => {
    if (!canProceed()) return;

    // Step 1 → 2: await the background upload
    if (state.step === 1) {
      const promise = uploadPromiseRef.current;
      if (!promise) {
        toast.error('Upload not started — please re-add your image');
        return;
      }
      // If upload is still in progress, show loading state and wait
      if (!state.productPublicUrl) {
        setState(s => ({ ...s, uploading: true }));
        try {
          const url = await promise;
          setState(s => ({ ...s, productPublicUrl: url, uploading: false, step: 2 }));
        } catch {
          toast.error('Upload failed — please try again');
          setState(s => ({ ...s, uploading: false }));
        }
        return;
      }
      // Upload already done — advance immediately
      patch('step', 2 as Step);
      return;
    }

    // Step 2 → 3: generate image script via API
    if (state.step === 2) {
      if (state.productPublicUrl && state.selectedActor) {
        fetchImageScript(state.productPublicUrl, state.selectedActor.image_url);
      }
      return;
    }

    // Step 3 → 4: submit image generation jobs
    if (state.step === 3) {
      submitImageJobs();
      patch('step', 4 as Step);
      return;
    }
  };

  const goBack = () => {
    if (state.step > 1) {
      patch('step', (state.step - 1) as Step);
    }
  };

  const handleCreateVideoInStudio = useCallback(() => {
    const { selectedImage, productName } = stateRef.current;
    if (!selectedImage) return;

    // The designed limit-moment: video isn't included in the free trial.
    // The handoff record survives the checkout redirect — the studio finishes
    // setup (script + frame) when the user lands back after paying.
    if (trialKind === 'free') {
      writeHandoff({ origin: 'payment', imageUrl: selectedImage.result, productName: productName || undefined });
      setUnlockOpen(true);
      return;
    }

    writeHandoff({ origin: 'direct', imageUrl: selectedImage.result, productName: productName || undefined });
    handleOpenChange(false);
    onComplete(selectedImage.result);
  }, [handleOpenChange, onComplete, trialKind]);

  const handleRegenerateScript = useCallback(() => {
    const { productPublicUrl, selectedActor } = stateRef.current;
    if (productPublicUrl && selectedActor) {
      fetchImageScript(productPublicUrl, selectedActor.image_url, true);
    }
  }, [fetchImageScript]);

  const handleRegenerateImages = useCallback(() => {
    submitImageJobs();
  }, [submitImageJobs]);

  /* ── Keyboard: Enter advances (Cmd/Ctrl+Enter from the script textarea) ── */
  const handleContentKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'Enter' || showCloseConfirm) return;
    // React portal events bubble through the REACT tree — keydowns from the
    // nested lightbox/actor-picker reach here. Their DOM lives outside this
    // dialog's content, so a containment check filters them out.
    if (!(e.currentTarget as Node).contains(e.target as Node)) return;
    const target = e.target as HTMLElement;
    if (target.closest('button, a')) return;
    const inField = target.closest('textarea, input');
    if (inField && !((e.metaKey || e.ctrlKey) && target.closest('textarea'))) return;

    if (state.step === 4) {
      if (state.selectedImage && !state.generatingImages) {
        e.preventDefault();
        handleCreateVideoInStudio();
      }
      return;
    }
    if (state.step === 2 && state.scriptLoading) return;
    if (state.step === 1 && state.uploading && !state.productPublicUrl) return;
    e.preventDefault();
    goNext();
  };

  /* ── Progress dots (4 dots — step 5 is beyond the dots) ── */
  const renderDots = () => (
    <div className="activation__dots" role="img" aria-label={`Step ${Math.min(state.step, 4)} of 4`}>
      {[1, 2, 3, 4].map(n => (
        <div
          key={n}
          aria-current={state.step === n ? 'step' : undefined}
          className={`activation__dot${state.step === n ? ' activation__dot--active' : ''}${state.step > n ? ' activation__dot--done' : ''}`}
        />
      ))}
    </div>
  );

  /* ── Footer per step ── */
  const renderFooter = () => {
    if (state.step === 4) {
      return (
        <div className="activation__footer activation__footer--stacked">
          {state.generatedImages.length > 0 ? (
            <button type="button" className="activation__script-btn" onClick={handleRegenerateImages}>
              <Icon name="refresh" />
              <span>Regenerate</span>
            </button>
          ) : null}
          <div className="activation__footer-row">
            <button type="button" className="activation__btn-back" onClick={goBack}>
              Back
            </button>
            <button
              type="button"
              className="activation__btn-next"
              disabled={!state.selectedImage || state.generatingImages}
              onClick={handleCreateVideoInStudio}
            >
              Create my video <Icon name="arrow_forward" />
            </button>
          </div>
        </div>
      );
    }

    const isUploading = state.step === 1 && state.uploading && !state.productPublicUrl;
    const isGeneratingScript = state.step === 2 && state.scriptLoading;

    return (
      <div className="activation__footer">
        {state.step > 1 ? (
          <button type="button" className="activation__btn-back" onClick={goBack} disabled={isGeneratingScript}>
            Back
          </button>
        ) : productPicking ? (
          <button type="button" className="activation__btn-back" onClick={() => stepUploadRef.current?.exitPicking()}>
            Back
          </button>
        ) : (
          <span />
        )}
        <div className="activation__footer-cta">
          {canProceed() && !isUploading && !isGeneratingScript && (
            <span className="activation__enter-hint">press <kbd>⏎ Enter</kbd></span>
          )}
          <button
            type="button"
            className="activation__btn-next"
            disabled={!canProceed() || isUploading || isGeneratingScript}
            onClick={goNext}
          >
            {isUploading ? 'Uploading...' : isGeneratingScript ? 'Generating...' : 'Continue'}
          </button>
        </div>
      </div>
    );
  };

  return (
    <>
    <Modal
      open={open}
      onOpenChange={handleOpenChange}
      width={1000}
      preventDismiss
      onEscapeKeyDown={handleEscapeClose}
      focusContentOnOpen
      onKeyDown={handleContentKeyDown}
    >
      <VisuallyHidden.Root asChild>
        <ModalTitle>Create your first ad</ModalTitle>
      </VisuallyHidden.Root>

      {/* Custom close button — confirms first when there's progress to lose */}
      <button
        className="vc-modal__close"
        aria-label="Close"
        type="button"
        onClick={requestClose}
      >
        <Icon name="close" />
      </button>

      {showCloseConfirm && (
        <div className="activation__confirm-scrim" onClick={() => setShowCloseConfirm(false)}>
          <div
            className="activation__confirm-card"
            role="alertdialog"
            aria-label="Leave without your ad?"
            onClick={e => e.stopPropagation()}
          >
            <div className="activation__confirm-title">Leave without your ad?</div>
            <p className="activation__confirm-body">
              {state.pendingJobIds.length > 0
                ? 'Your ad images are still generating — leave now and this setup is discarded.'
                : `You're ${5 - state.step} step${5 - state.step === 1 ? '' : 's'} from your first ad — your progress will be discarded.`}
            </p>
            <button
              type="button"
              className="activation__btn-next activation__confirm-keep"
              autoFocus
              onClick={() => setShowCloseConfirm(false)}
            >
              Keep creating
            </button>
            <button type="button" className="activation__confirm-discard" onClick={closeAndReset}>
              Discard and close
            </button>
          </div>
        </div>
      )}

      <div className="activation__header">
        {renderDots()}
        <div className="activation__counter">
          <span key={state.step} className="activation__counter-current">
            {String(Math.min(state.step, 4)).padStart(2, '0')}
          </span>
          <span className="activation__counter-total">/ 04</span>
        </div>
      </div>

      <div className="activation__body">
        <div
          key={`${state.step}:${state.step === 2 && state.scriptLoading ? 'writing' : 'main'}`}
          className="activation__step"
          data-dir={state.step === 2 && state.scriptLoading ? 'fwd' : dirRef.current}
        >
          {state.step === 1 ? (
            <StepUpload
              ref={stepUploadRef}
              value={state.productImage}
              onChange={handleProductChange}
              onUploadStart={handleUploadStart}
              uploading={state.uploading}
              uploaded={!!state.productPublicUrl}
              onProductTitle={handleProductTitle}
              onPickingChange={handlePickingChange}
            />
          ) : state.step === 2 ? (
            state.scriptLoading ? (
              <div>
                <div className="activation__title">Writing your script...</div>
                <div className="activation__subtitle">
                  Analyzing your product and actor to craft the perfect direction.
                </div>
                <div className="activation__compose">
                  {state.productImage && (
                    <span className="activation__compose-thumb">
                      <img src={state.productImage.src} alt="Your product" />
                    </span>
                  )}
                  <span className="activation__compose-x">×</span>
                  {state.selectedActor && (
                    <span className="activation__compose-thumb">
                      <img src={state.selectedActor.image_url} alt={state.selectedActor.name || 'Your creator'} />
                    </span>
                  )}
                </div>
                <div key={phraseIdx} className="activation__compose-phrase">
                  {COMPOSE_PHRASES[phraseIdx]}
                </div>
              </div>
            ) : (
              <StepActor
                actors={systemActors.filter(a => a.featured)}
                value={state.selectedActor}
                onChange={handleActorChange}
                onSeeAll={handleOpenFullPicker}
              />
            )
          ) : state.step === 3 ? (
            <StepScript
              value={state.script}
              onChange={handleScriptChange}
              loading={state.scriptLoading}
              onRegenerate={handleRegenerateScript}
              scriptVersion={scriptVersion}
            />
          ) : (
            <StepGenerate
              images={state.generatedImages}
              value={state.selectedImage}
              onChange={handleImageChange}
              generating={state.generatingImages}
              pendingCount={state.pendingJobIds.length}
              onRegenerate={handleRegenerateImages}
              productName={state.productName}
              onProductNameChange={handleProductNameChange}
            />
          )}
        </div>
      </div>

      {renderFooter()}
    </Modal>

    <ActorPickerModal
      open={fullPickerOpen}
      onOpenChange={setFullPickerOpen}
      actors={systemActors}
      userActors={userActors}
      favoriteIds={favoriteIds}
      onToggleFavorite={toggleFavorite}
      onUploadActor={uploadActor}
      onDeleteActor={deleteActor}
      onRenameActor={renameActor}
      onSelect={handleFullPickerSelect}
    />

    <UnlockVideoModal
      open={unlockOpen}
      onOpenChange={setUnlockOpen}
      workspaceId={workspaceId}
      onSkip={() => {
        // Continue to the studio without paying — the setup still runs there;
        // locked models carry the upgrade story.
        const { selectedImage, productName } = stateRef.current;
        if (selectedImage) {
          writeHandoff({ origin: 'skip', imageUrl: selectedImage.result, productName: productName || undefined });
        }
        setUnlockOpen(false);
        handleOpenChange(false);
        onComplete(selectedImage?.result);
      }}
    />
    <FreeCreditsExhaustedModal
      open={exhaustedOpen}
      onOpenChange={setExhaustedOpen}
      workspaceId={workspaceId}
    />
    </>
  );
}
