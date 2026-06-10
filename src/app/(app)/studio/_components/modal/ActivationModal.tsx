'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { toast } from 'sonner';
import { Modal, ModalTitle } from '../ui/Modal';
import { Icon } from '../ui/Icon';
import * as VisuallyHidden from '@radix-ui/react-visually-hidden';
import { StepUpload } from './activation/StepUpload';
import { StepActor } from './activation/StepActor';
import { StepScript, INITIAL_SCRIPT } from './activation/StepScript';
import { StepGenerate } from './activation/StepGenerate';
import { ActorPickerModal } from './ActorPickerModal';
import { useStudio } from '@/app/(app)/studio/_lib/studio-context';
import { useActors } from '@/app/(app)/studio/_lib/use-actors';
import { useSubmitJob, useActiveJobs, JobSubmitError } from '@/app/(app)/studio/_lib/use-jobs';
import { useBillingModal } from '@/lib/billing/use-billing-modal';
import { UnlockVideoModal } from '../billing/UnlockVideoModal';
import { FreeCreditsExhaustedModal } from '../billing/FreeCreditsExhaustedModal';
import { useStudioFormStore } from '@/lib/stores/studio-form-store';
import type { AssetPayload } from '@/app/(app)/studio/_lib/types';
import type { Vendor, ResultType } from '@/lib/job-engine/types';

type Step = 1 | 2 | 3 | 4 | 5;

interface ActivationModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onComplete: (selectedImage?: string) => void;
}

const LOADING_PHRASES = [
  'Writing your video script...',
  'Analysing your image...',
  'Crafting the perfect hook...',
  'Locking down keyframes...',
  'Preparing studio...',
];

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
    generatingVideo: false,
  };
}

export function ActivationModal({ open, onOpenChange, onComplete }: ActivationModalProps) {
  const [state, setState] = useState(getInitialState);
  const [fullPickerOpen, setFullPickerOpen] = useState(false);
  const [unlockOpen, setUnlockOpen] = useState(false);
  const [exhaustedOpen, setExhaustedOpen] = useState(false);
  const { trialKind, workspaceId } = useBillingModal();
  const { setMedia } = useStudio();
  const { systemActors, userActors, favoriteIds, toggleFavorite, uploadActor, deleteActor, renameActor } = useActors();
  const uploadPromiseRef = useRef<Promise<string> | null>(null);
  const scriptAbortRef = useRef<AbortController | null>(null);
  const videoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;
  const prevPendingRef = useRef(0);

  const [loadingPhraseIdx, setLoadingPhraseIdx] = useState(0);
  useEffect(() => {
    if (!state.generatingVideo) { setLoadingPhraseIdx(0); return; }
    const interval = setInterval(() => {
      setLoadingPhraseIdx(i => (i + 1) % LOADING_PHRASES.length);
    }, 4000);
    return () => clearInterval(interval);
  }, [state.generatingVideo]);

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

  const closeAndReset = useCallback(() => {
    const src = stateRef.current.productImage?.src;
    if (src && src.startsWith('blob:')) URL.revokeObjectURL(src);
    setState(getInitialState());
    uploadPromiseRef.current = null;
    scriptAbortRef.current?.abort();
    if (videoTimerRef.current) clearTimeout(videoTimerRef.current);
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

  /** Fetch the video script and prefill the studio form. No navigation. */
  const prepareStudioHandoff = useCallback(async (): Promise<boolean> => {
    const { selectedImage, productName } = stateRef.current;
    if (!selectedImage) return false;

    const res = await fetch('/api/activation/video-script', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        selectedImageUrl: selectedImage.result,
        productName: productName || undefined,
        videoModel: 'Seedance 2.0',
      }),
    });
    if (!res.ok) return false;
    const script = await res.json();

    const { patchForm, setTool } = useStudioFormStore.getState();
    patchForm('videoCreate', {
      prompt: JSON.stringify(script, null, 2),
      images: [{ url: selectedImage.result, name: 'activation-frame.png', slot: 0 }],
      imageMode: 'frames',
      model: 'seedance2',
      aspectRatio: '9:16',
      duration: 15,
      generateAudio: true,
      draftMode: true,
    });
    setTool('video', 'create');
    return true;
  }, []);

  const handleCreateVideoInStudio = useCallback(async () => {
    const { selectedImage } = stateRef.current;
    if (!selectedImage) return;

    // The designed limit-moment: video isn't included in the free trial.
    // Prefill the studio in the background so it's ready after the upgrade.
    if (trialKind === 'free') {
      void prepareStudioHandoff().catch(() => {});
      setUnlockOpen(true);
      return;
    }

    setState(s => ({ ...s, generatingVideo: true }));
    try {
      const ok = await prepareStudioHandoff();
      if (!ok) throw new Error('Video script generation failed');

      setMedia('video');
      useStudioFormStore.getState().emitEvent('activation-handoff');

      handleOpenChange(false);
      onComplete(selectedImage.result);
      toast.success('Studio ready — hit Generate');
    } catch {
      toast.error('Failed to generate video script — try again');
      setState(s => ({ ...s, generatingVideo: false }));
    }
  }, [handleOpenChange, onComplete, setMedia, trialKind, prepareStudioHandoff]);

  const handleRegenerateScript = useCallback(() => {
    const { productPublicUrl, selectedActor } = stateRef.current;
    if (productPublicUrl && selectedActor) {
      fetchImageScript(productPublicUrl, selectedActor.image_url, true);
    }
  }, [fetchImageScript]);

  const handleRegenerateImages = useCallback(() => {
    submitImageJobs();
  }, [submitImageJobs]);

  /* ── Progress dots (4 dots — step 5 is beyond the dots) ── */
  const renderDots = () => (
    <div className="activation__dots">
      {[1, 2, 3, 4].map(n => (
        <div
          key={n}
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
          {state.generatedImages.length > 0 && !state.generatingVideo ? (
            <button type="button" className="activation__script-btn" onClick={handleRegenerateImages}>
              <Icon name="refresh" />
              <span>Regenerate</span>
            </button>
          ) : null}
          <div className="activation__footer-row">
            <button type="button" className="activation__btn-back" onClick={goBack} disabled={state.generatingVideo}>
              Back
            </button>
            <button
              type="button"
              className="activation__btn-next"
              disabled={!state.selectedImage || state.generatingImages || state.generatingVideo}
              onClick={handleCreateVideoInStudio}
            >
              {state.generatingVideo ? (
                <><span className="vc-spinner" /> {LOADING_PHRASES[loadingPhraseIdx]}</>
              ) : (
                <>Create video in studio <Icon name="arrow_forward" /></>
              )}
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
        ) : (
          <span />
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
    );
  };

  return (
    <>
    <Modal open={open} onOpenChange={handleOpenChange} width={900} preventDismiss>
      <VisuallyHidden.Root asChild>
        <ModalTitle>Create your first ad</ModalTitle>
      </VisuallyHidden.Root>

      {/* Custom close button — triggers confirmation instead of closing directly */}
      <button
        className="vc-modal__close"
        aria-label="Close"
        type="button"
        onClick={() => setShowCloseConfirm(true)}
      >
        <Icon name="close" />
      </button>

      {showCloseConfirm && (
        <div className="activation__close-confirm">
          <p>If you close this dialog, your progress in the flow won&apos;t be saved.</p>
          <div className="activation__close-confirm-actions">
            <button type="button" className="btn-secondary" onClick={closeAndReset}>Close</button>
            <button type="button" className="btn-primary-sm" onClick={() => setShowCloseConfirm(false)}>Stay</button>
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
        {state.step === 1 ? (
          <StepUpload
            value={state.productImage}
            onChange={handleProductChange}
            onUploadStart={handleUploadStart}
          />
        ) : state.step === 2 ? (
          state.scriptLoading ? (
            <div>
              <div className="activation__title">Writing your script...</div>
              <div className="activation__subtitle">
                Analyzing your product and actor to craft the perfect direction.
              </div>
              <div className="activation__generating">
                <span className="vc-spinner" />
                <span>Generating script...</span>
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
        // Continue to the studio without paying — the video form was already
        // prefilled in the background; locked models carry the upgrade story.
        setMedia('video');
        useStudioFormStore.getState().emitEvent('activation-handoff');
        setUnlockOpen(false);
        handleOpenChange(false);
        onComplete(stateRef.current.selectedImage?.result);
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
