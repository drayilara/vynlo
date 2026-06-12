'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import type { Asset, VideoModel } from './_lib/types';
import type { JobRow } from '@/lib/job-engine/types';
import { useStudio } from './_lib/studio-context';
import { useAssetPipe } from './_lib/use-asset-pipe';
import { useSubmitJob, useActiveJobs, useJobHistory } from './_lib/use-jobs';
import {
  buildImageCreatePayload,
  buildVideoCreatePayload,
  buildLipSyncPayload,
  buildRemixPayload,
  getVendorModelId,
  MODEL_VENDOR,
} from './_lib/payload-builders';
import { validate } from './_lib/validation';
import { GENERATION_LIMITS, MODELS_LIPSYNC } from './_lib/data';
import { getCreditCost } from './_lib/credit-config';
import { LIPSYNC_MAX_AUDIO, getCompatibleModelIds } from './_lib/lipsync-constraints';
import { Modal, ModalTitle } from './_components/ui/Modal';
import { AudioModelMismatchModal } from './_components/modal/AudioModelMismatchModal';
import { DraftQualityMismatchModal } from './_components/modal/DraftQualityMismatchModal';
import { getModelCaps, VIDEO_MODEL_NAMES } from './_lib/video-utils';
import { resolveImageModel } from './_lib/model-config';
import { useToast } from '@/lib/toast';
import { refreshWalletCache } from './_lib/use-wallet';
import { useStudioFormStore, reapplyAfterNextDbLoad } from '@/lib/stores/studio-form-store';
import { ToolPanel } from './_components/tool/ToolPanel';
import { Output } from './_components/output/Output';
import { useBillingModal } from '@/lib/billing/use-billing-modal';
import { refreshBillingStateCache } from '@/lib/billing/use-billing-state';
import { BuyCreditsModal } from './_components/billing/BuyCreditsModal';
import { PlanSelectionModal } from './_components/billing/PlanSelectionModal';
import { FreeCreditsExhaustedModal } from './_components/billing/FreeCreditsExhaustedModal';
import { useActors } from './_lib/use-actors';
import { StudioSetupModal, type SetupPhase } from './_components/modal/StudioSetupModal';
import {
  readHandoff,
  clearHandoff,
  ensureVideoScript,
  completeHandoff,
  isHandoffEligible,
  type HandoffRecord,
} from '@/lib/activation/handoff';

// Guards the activation-handoff setup against Strict-mode double effects and
// remounts — keyed on the record so a future handoff can run again.
let activeHandoffKey: string | null = null;

export default function StudioPage() {
  const { collapsed, media, isMobile, mobilePanel, setMobilePanel, setMedia } = useStudio();
  const { showToast } = useToast();
  const { submitJob } = useSubmitJob();
  const { history, hasMore, loading: historyLoading, loadMore, refresh: refreshHistory, removeItem: removeHistoryItem } = useJobHistory();
  const [resultsReady, setResultsReady] = useState(false);
  const { activeJobs, track: trackJob, dismiss: dismissJob } = useActiveJobs({
    onCreditRefund: (credits) => {
      showToast(`We have refunded ${credits} credits`, 'success');
      refreshWalletCache();
    },
    onJobCompleted: () => {
      refreshHistory();
      refreshBillingStateCache();
      // Signal the Results tab when a job completes while user is on Create
      if (isMobile && mobilePanel === 'create') setResultsReady(true);
    },
  });
  const showResultsRef = useRef<(() => void) | null>(null);
  const billing = useBillingModal();
  const { checkAndGenerate } = billing;

  // First-video at cost: PAID trial users who haven't generated a video yet.
  // Free-kind trials never qualify (video models are locked for them).
  // Local flag hides the discount immediately after the first video is fired off.
  const [firstVideoFired, setFirstVideoFired] = useState(false);
  const isFirstVideo =
    !firstVideoFired &&
    billing.billingState?.type === 'trial_active' &&
    billing.billingState.trial.kind === 'paid' &&
    !billing.billingState.trial.first_video_generated;
  const { uploadActor, isAdmin } = useActors();
  const [setupPhase, setSetupPhase] = useState<SetupPhase | null>(null);
  const [ctaPulse, setCtaPulse] = useState(false);
  const [systemActorAsset, setSystemActorAsset] = useState<Asset | null>(null);
  const [systemActorForm, setSystemActorForm] = useState({ name: '', gender: 'female', age_range: '25-35', vertical: 'beauty' });
  const [systemActorSaving, setSystemActorSaving] = useState(false);

  // Activation handoff — finish setting up the user's video behind an
  // undismissable modal: generate the video script, prefill the form,
  // then hand the user a single Generate click.
  const runHandoffSetup = useCallback(async (record: HandoffRecord) => {
    setSetupPhase('script');
    setMedia('video');
    try {
      const script = await ensureVideoScript(record);
      setSetupPhase('placing');
      completeHandoff(script, record);
      // The DB form-hydration replaces `forms` when it lands — if a load
      // settles after this patch, apply it once more.
      reapplyAfterNextDbLoad(() => completeHandoff(script, record));
      await new Promise(r => setTimeout(r, 600));
      clearHandoff();
      setSetupPhase('ready');
      setTimeout(() => {
        setSetupPhase(null);
        // Hand the eye to the real Generate button as the modal closes
        setCtaPulse(true);
        setTimeout(() => setCtaPulse(false), 3500);
      }, 1800);
    } catch {
      setSetupPhase('error');
    }
  }, [setMedia]);

  // If the user navigates away while the setup errored, release the guard so
  // a return visit re-fires the modal (retry stays available).
  const setupPhaseRef = useRef(setupPhase);
  setupPhaseRef.current = setupPhase;
  useEffect(() => () => {
    if (setupPhaseRef.current === 'error') activeHandoffKey = null;
  }, []);

  useEffect(() => {
    const record = readHandoff();
    if (!record) return;
    const key = `${record.origin}:${record.createdAt}`;
    if (activeHandoffKey === key) return;
    if (!isHandoffEligible(record, billing.billingState ?? null)) return;
    activeHandoffKey = key;
    void runHandoffSetup(record);
  }, [billing.billingState, runHandoffSetup]);

  const handleSaveAsActor = useCallback(async (asset: Asset) => {
    try {
      const res = await fetch(asset.src);
      const blob = await res.blob();
      const ext = asset.src.split('.').pop()?.split('?')[0] || 'jpg';
      const file = new File([blob], `actor.${ext}`, { type: blob.type });
      await uploadActor(file);
      showToast('Saved as actor', 'success');
    } catch {
      showToast('Failed to save as actor', 'error');
    }
  }, [uploadActor, showToast]);

  const handleSaveAsSystemActor = useCallback((asset: Asset) => {
    setSystemActorAsset(asset);
    setSystemActorForm({ name: '', gender: 'female', age_range: '25-35', vertical: 'beauty' });
  }, []);

  const submitSystemActor = useCallback(async () => {
    if (!systemActorAsset) return;
    setSystemActorSaving(true);
    try {
      const res = await fetch('/api/admin/actors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image_url: systemActorAsset.src, ...systemActorForm }),
      });
      if (!res.ok) throw new Error();
      showToast('Saved as system actor', 'success');
      setSystemActorAsset(null);
    } catch {
      showToast('Failed to save system actor', 'error');
    } finally {
      setSystemActorSaving(false);
    }
  }, [systemActorAsset, systemActorForm, showToast]);

  // Dismiss a failed job: optimistic UI removal + persist to DB
  const handleDismissJob = useCallback((jobId: string) => {
    dismissJob(jobId);
    removeHistoryItem(jobId);
    fetch(`/api/jobs/${jobId}`, { method: 'PATCH' }).catch(() => {});
  }, [dismissJob, removeHistoryItem]);

  // ── Form state from Zustand store (persisted to localStorage + DB) ──
  const toolPerMedia = useStudioFormStore(s => s.toolPerMedia);
  const forms = useStudioFormStore(s => s.forms);
  const toolW = useStudioFormStore(s => s.toolW);
  const storePatchForm = useStudioFormStore(s => s.patchForm);
  const storeSetForms = useStudioFormStore(s => s.setForms);
  const storeSetTool = useStudioFormStore(s => s.setTool);
  const storeSetToolW = useStudioFormStore(s => s.setToolW);

  const editTool = toolPerMedia[media] ?? null;

  const genLimits = GENERATION_LIMITS[media] || GENERATION_LIMITS.image;
  const [numGenerations, setNumGenerations] = useState(genLimits.default);
  const [mismatch, setMismatch] = useState<{ audioDuration: number; modelId: string } | null>(null);
  const [draftQualityMismatch, setDraftQualityMismatch] = useState(false);

  // Reset generation count when media changes (rerender-derived-state-no-effect).
  const prevMediaRef = useRef(media);
  if (media !== prevMediaRef.current) {
    prevMediaRef.current = media;
    setNumGenerations(genLimits.default);
  }

  const setEditTool = useCallback((tool: string | null) => {
    storeSetTool(media, tool);
  }, [media, storeSetTool]);

  const setForm = useCallback((key: string, patch: Record<string, unknown>) => {
    storePatchForm(key, patch);
  }, [storePatchForm]);

  // Tool pane resize
  const TOOL_MIN = 380;
  const TOOL_MAX = 640;
  const [dragging, setDragging] = useState(false);

  const startResize = (e: React.PointerEvent) => {
    e.preventDefault();
    const startX = e.clientX;
    const startW = toolW;
    document.body.setAttribute('data-resizing', 'true');
    setDragging(true);
    let raf = 0;
    let pending = startW;
    const apply = () => { raf = 0; storeSetToolW(pending); };
    const move = (ev: PointerEvent) => {
      const ws = document.querySelector('.workspace') as HTMLElement;
      if (!ws) return;
      const dx = ev.clientX - startX;
      const total = ws.getBoundingClientRect().width;
      const navW = collapsed ? 64 : 232;
      const gutter = 10;
      const outputMin = 360;
      const maxByViewport = Math.max(TOOL_MIN, total - navW - gutter - outputMin);
      pending = Math.min(Math.min(TOOL_MAX, maxByViewport), Math.max(TOOL_MIN, startW + dx));
      if (!raf) raf = requestAnimationFrame(apply);
    };
    const up = () => {
      if (raf) cancelAnimationFrame(raf);
      document.body.removeAttribute('data-resizing');
      setDragging(false);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };

  // Set --tool-w CSS variable on workspace
  useEffect(() => {
    const ws = document.querySelector('.workspace') as HTMLElement;
    if (ws) ws.style.setProperty('--tool-w', toolW + 'px');
  }, [toolW]);

  const useAssetIn = useAssetPipe();

  // Delete an asset from history — optimistic UI removal + API delete
  const deleteAsset = useCallback(async (asset: Asset) => {
    // Optimistically remove from UI immediately
    removeHistoryItem(asset.id);
    dismissJob(asset.id);

    try {
      const res = await fetch(`/api/jobs/${asset.id}`, { method: 'DELETE' });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Delete failed' }));
        throw new Error(err.error);
      }
      showToast('Asset deleted', 'success');
    } catch {
      // Revalidate to restore the optimistically removed item
      refreshHistory();
      showToast('Failed to delete', 'error');
    }
  }, [removeHistoryItem, dismissJob, refreshHistory, showToast]);

  // Coordinated bulk delete: optimistic removal for all, then settle every request
  // and report partial failures honestly instead of N independent toasts/refetches.
  const deleteAssets = useCallback(async (assets: Asset[]) => {
    if (assets.length === 0) return;
    for (const a of assets) {
      removeHistoryItem(a.id);
      dismissJob(a.id);
    }
    const results = await Promise.allSettled(assets.map(async (a) => {
      const res = await fetch(`/api/jobs/${a.id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
    }));
    const failed = results.filter(r => r.status === 'rejected').length;
    if (failed > 0) {
      // Restore anything the server still has
      refreshHistory();
      showToast(`Failed to delete ${failed} of ${assets.length}`, 'error');
    } else {
      showToast(assets.length === 1 ? 'Asset deleted' : `Deleted ${assets.length} assets`, 'success');
    }
  }, [removeHistoryItem, dismissJob, refreshHistory, showToast]);

  // Submit a real job to the backend with vendor-specific payload.
  // Reads forms via getState() to keep callback stable (rerender-functional-setstate).
  const [submitting, setSubmitting] = useState(false);
  const generate = useCallback(async () => {
    setSubmitting(true);
    try {
      const f = useStudioFormStore.getState().forms;
      const kind: 'image' | 'video' = media === 'video' ? 'video' : 'image';

      let modelId: string;
      let tool: string;
      let prompt: string;
      let payload: Record<string, unknown>;

      if (media === 'image' && editTool === 'create') {
        modelId = resolveImageModel(f.imageCreate.model);
        tool = 'image.create';
        prompt = f.imageCreate.prompt;
        payload = buildImageCreatePayload(modelId, f.imageCreate);
      } else if (media === 'image' && editTool === 'remix') {
        modelId = resolveImageModel(f.remix.model);
        tool = 'image.remix';
        prompt = f.remix.prompt;
        payload = await buildRemixPayload(modelId, f.remix);
      } else if (media === 'video' && editTool === 'lipsync') {
        modelId = f.lipsync.model || 'seedance2';
        tool = 'video.lipsync';
        prompt = f.lipsync.prompt;

        // Check audio duration vs model limit before building payload
        const audioDur = f.lipsync.audioConfig?.duration ?? 0;
        const maxAudio = LIPSYNC_MAX_AUDIO[modelId];
        if (maxAudio && audioDur > maxAudio) {
          setMismatch({ audioDuration: audioDur, modelId });
          return;
        }

        payload = await buildLipSyncPayload(modelId, f.lipsync);
      } else if (media === 'video' && editTool === 'create') {
        modelId = f.videoCreate.model || 'seedance2';
        tool = 'video.create';
        prompt = f.videoCreate.prompt;

        // Check draft mode vs quality before building payload
        const videoCaps = getModelCaps(modelId);
        if (f.videoCreate.draftMode && videoCaps.draftQualityDisabled.includes(f.videoCreate.quality)) {
          setDraftQualityMismatch(true);
          return;
        }

        // Backstop: a locally-added image may now exceed the cap if the user switched to a stricter model.
        const imgCapBytes = videoCaps.imageConstraints.maxSizeMB * 1024 * 1024;
        const oversized = f.videoCreate.images.find(i => i.url && i.sizeBytes && i.sizeBytes > imgCapBytes);
        if (oversized) {
          const mb = (oversized.sizeBytes! / 1024 / 1024).toFixed(1);
          const modelName = VIDEO_MODEL_NAMES[modelId as VideoModel] ?? 'This model';
          showToast(`${modelName} accepts images up to ${videoCaps.imageConstraints.maxSizeMB} MB, but "${oversized.name ?? 'an image'}" is ${mb} MB. Remove it or switch models.`, 'error');
          return;
        }

        payload = await buildVideoCreatePayload(modelId, f.videoCreate);
      } else {
        return; // unknown tool — bail
      }

      // Client-side validation
      const valImages =
        tool === 'video.lipsync' ? (f.lipsync.actor ? [f.lipsync.actor] : [])
        : tool === 'video.create' ? f.videoCreate.images.map(i => i.url)
        : tool === 'image.remix' ? (f.remix.sources ?? [])
        : undefined;

      const valAudio =
        tool === 'video.lipsync' && f.lipsync.audioConfig
          ? { url: f.lipsync.audioConfig.audioUrl ?? '', duration: f.lipsync.audioConfig.duration ?? 0 }
          : null;

      const valControls =
        tool === 'image.create' ? f.imageCreate.controls
        : tool === 'image.remix' ? f.remix.controls
        : undefined;

      const errors = validate({ tool, modelId, prompt, images: valImages, audio: valAudio, controls: valControls });
      if (errors.length > 0) {
        errors.forEach(e => showToast(e, 'error'));
        return;
      }

      const vendor = MODEL_VENDOR[modelId] || 'kie';
      const vendorModelId = getVendorModelId(modelId);

      // Compute per-job credit cost from central config
      let creditCost = 0;
      if (tool === 'image.create' || tool === 'image.remix') {
        const imgControls = tool === 'image.create' ? f.imageCreate.controls : f.remix.controls;
        creditCost = getCreditCost(modelId, tool, { resolution: imgControls.resolution as string, quality: imgControls.quality as string });
      } else if (tool === 'video.create') {
        creditCost = getCreditCost(modelId, 'video', { quality: f.videoCreate.quality, draft: f.videoCreate.draftMode, duration: f.videoCreate.duration, firstVideo: isFirstVideo });
      } else if (tool === 'video.lipsync') {
        creditCost = getCreditCost(modelId, 'lipsync', { resolution: f.lipsync.resolution, draft: f.lipsync.draftMode, duration: f.lipsync.audioConfig?.duration, firstVideo: isFirstVideo });
      }

      const jobInput = { tool, model_id: vendorModelId, vendor, prompt, payload, result_type: kind, credit_cost: creditCost };

      // Hide the first-video discount immediately after firing
      if (isFirstVideo && (tool === 'video.create' || tool === 'video.lipsync')) {
        setFirstVideoFired(true);
      }

      await Promise.all(
        Array.from({ length: numGenerations }, () =>
          submitJob(jobInput)
            .then(({ id }) => trackJob(id))
            .catch(err => {
              console.error('[generate] submit failed', err);
              const msg = err instanceof Error ? err.message : 'Failed to submit job';
              showToast(msg, 'error');
            }),
        ),
      );
    } catch (err) {
      console.error('[generate] failed', err);
      const msg = err instanceof Error ? err.message : 'Something went wrong. Please try again.';
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  }, [media, editTool, numGenerations, submitJob, trackJob, showToast, isFirstVideo]);

  // Handle audio-model mismatch: switch model and regenerate
  const pendingGenerateRef = useRef(false);
  const handleMismatchConfirm = useCallback((newModelId: string) => {
    setForm('lipsync', { model: newModelId });
    setMismatch(null);
    pendingGenerateRef.current = true;
  }, [setForm]);

  // Handle draft-quality mismatch: switch to HD and regenerate
  const handleDraftQualityConfirm = useCallback(() => {
    setForm('videoCreate', { quality: 'hd' });
    setDraftQualityMismatch(false);
    pendingGenerateRef.current = true;
  }, [setForm]);

  // Trigger generation after mismatch model switch — generate reads via getState()
  // so Zustand state is already current; the ref just gates the call to the next render.
  useEffect(() => {
    if (pendingGenerateRef.current) {
      pendingGenerateRef.current = false;
      generate();
    }
  }); // intentionally no deps — fires once after the re-render from setMismatch(null)

  // Gate generate behind billing + switch to results pane
  const handleGenerate = useCallback(() => {
    showResultsRef.current?.();
    // creditCost is computed inside generate(), but we need it for the gate.
    // Read it from the form store directly (same pattern as generate()).
    const f = useStudioFormStore.getState().forms;
    let cost = 0;
    let modelId = '';
    if (media === 'image') {
      const ctrl = editTool === 'remix' ? f.remix.controls : f.imageCreate.controls;
      const mid = editTool === 'remix'
        ? resolveImageModel(f.remix.model)
        : resolveImageModel(f.imageCreate.model);
      modelId = mid;
      cost = getCreditCost(mid, editTool === 'remix' ? 'image.remix' : 'image.create', { resolution: ctrl.resolution as string, quality: ctrl.quality as string });
    } else if (editTool === 'create') {
      modelId = f.videoCreate.model || 'seedance2';
      cost = getCreditCost(modelId, 'video', { quality: f.videoCreate.quality, draft: f.videoCreate.draftMode, duration: f.videoCreate.duration, firstVideo: isFirstVideo });
    } else if (editTool === 'lipsync') {
      modelId = f.lipsync.model || 'seedance2';
      cost = getCreditCost(modelId, 'lipsync', { resolution: f.lipsync.resolution, draft: f.lipsync.draftMode, duration: f.lipsync.audioConfig?.duration, firstVideo: isFirstVideo });
    }
    // Model entitlement first — a locked model must never surface as "not enough credits"
    if (modelId && !billing.checkModelAllowed(modelId)) return;
    checkAndGenerate(cost * numGenerations, generate);
  }, [generate, media, editTool, checkAndGenerate, billing.checkModelAllowed, numGenerations, isFirstVideo]);

  // Derive mismatch modal data during render (rerender-derived-state-no-effect)
  const mismatchCurrentModel = mismatch ? MODELS_LIPSYNC.find(m => m.id === mismatch.modelId) : undefined;
  const mismatchCompatibleModels = mismatch
    ? MODELS_LIPSYNC.filter(m => getCompatibleModelIds(mismatch.audioDuration).includes(m.id))
    : [];

  const toolPanelEl = (
    <ToolPanel
      media={media}
      editTool={editTool}
      setEditTool={setEditTool}
      forms={forms}
      setForm={setForm}
      onGenerate={handleGenerate}
      submitting={submitting}
      numGenerations={numGenerations}
      onNumGenerationsChange={setNumGenerations}
      maxGenerations={isFirstVideo && media === 'video' ? 1 : genLimits.max}
      isFirstVideo={isFirstVideo}
      freeTrialActive={billing.trialKind === 'free'}
      onLockedModelClick={billing.checkModelAllowed}
      ctaPulse={ctaPulse}
    />
  );

  const outputEl = (
    <Output
      media={media}
      activeJobs={activeJobs}
      generate={generate}
      onDismissJob={handleDismissJob}
      hasHistory={history.length > 0 || activeJobs.length > 0}
      history={history}
      hasMore={hasMore}
      historyLoading={historyLoading}
      onLoadMore={loadMore}
      useAssetIn={useAssetIn}
      onDeleteAsset={deleteAsset}
      onDeleteAssets={deleteAssets}
      onSaveAsActor={handleSaveAsActor}
      onSaveAsSystemActor={isAdmin ? handleSaveAsSystemActor : undefined}
      isAdmin={isAdmin}
      showResultsRef={showResultsRef}
    />
  );

  return (
    <>
      {isMobile ? (
        <>
          <div className="mobile-panel" style={{ display: mobilePanel === 'create' ? 'contents' : 'none' }}>
            {toolPanelEl}
          </div>
          <div className="mobile-panel" style={{ display: mobilePanel === 'results' ? 'contents' : 'none' }}>
            {outputEl}
          </div>
          <div className="mobile-tabs">
            <button
              className="mobile-tabs__tab"
              data-active={mobilePanel === 'create' || undefined}
              onClick={() => setMobilePanel('create')}
              type="button"
            >
              Create
            </button>
            <button
              className="mobile-tabs__tab"
              data-active={mobilePanel === 'results' || undefined}
              onClick={() => { setMobilePanel('results'); setResultsReady(false); }}
              type="button"
            >
              Results
              {mobilePanel === 'create' && resultsReady && (
                <span className="mobile-tabs__ready-dot" />
              )}
              {mobilePanel === 'create' && !resultsReady && activeJobs.some(j => j.status === 'queued' || j.status === 'running') && (
                <span className="mobile-tabs__badge" />
              )}
            </button>
          </div>
        </>
      ) : (
        <>
          {toolPanelEl}
          <div
            className="gutter"
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize form pane"
            aria-valuemin={TOOL_MIN}
            aria-valuemax={TOOL_MAX}
            aria-valuenow={toolW}
            tabIndex={0}
            data-dragging={dragging}
            onPointerDown={startResize}
            onDoubleClick={() => storeSetToolW(380)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowLeft')  { e.preventDefault(); storeSetToolW(Math.max(TOOL_MIN, toolW - (e.shiftKey ? 40 : 12))); }
              if (e.key === 'ArrowRight') { e.preventDefault(); storeSetToolW(Math.min(TOOL_MAX, toolW + (e.shiftKey ? 40 : 12))); }
              if (e.key === 'Home') { e.preventDefault(); storeSetToolW(380); }
            }}
            title="Drag to resize · Double-click to reset"
          />
          {outputEl}
        </>
      )}
      {mismatch ? (
        <AudioModelMismatchModal
          open
          onOpenChange={(open) => { if (!open) setMismatch(null); }}
          currentModelName={mismatchCurrentModel?.name ?? mismatch.modelId}
          audioDuration={mismatch.audioDuration}
          currentMaxDuration={LIPSYNC_MAX_AUDIO[mismatch.modelId] ?? 0}
          compatibleModels={mismatchCompatibleModels}
          onConfirm={handleMismatchConfirm}
        />
      ) : null}
      {draftQualityMismatch && (
        <DraftQualityMismatchModal
          open
          onOpenChange={(open) => { if (!open) setDraftQualityMismatch(false); }}
          onConfirm={handleDraftQualityConfirm}
        />
      )}
      <BuyCreditsModal
        open={billing.modalState?.type === 'buy_credits'}
        onOpenChange={(open) => { if (!open) billing.close(); }}
        context={billing.modalState?.type === 'buy_credits' && billing.modalState.shortfall ? 'insufficient_credits' : 'standalone'}
        shortfall={billing.modalState?.type === 'buy_credits' ? billing.modalState.shortfall : undefined}
        workspaceId={billing.workspaceId}
      />
      <PlanSelectionModal
        open={billing.modalState?.type === 'plan_selection'}
        onOpenChange={(open) => { if (!open) billing.close(); }}
        context={billing.modalState?.type === 'plan_selection' ? billing.modalState.context : 'resubscribe'}
        lockedCredits={billing.billingState?.type === 'trial_locked' ? billing.billingState.trial.credits : undefined}
        workspaceId={billing.workspaceId}
      />
      <FreeCreditsExhaustedModal
        open={billing.modalState?.type === 'free_credits_exhausted'}
        onOpenChange={(open) => { if (!open) billing.close(); }}
        workspaceId={billing.workspaceId}
      />

      {/* ── Save as system actor modal ── */}
      <Modal open={!!systemActorAsset} onOpenChange={(o) => { if (!o) setSystemActorAsset(null); }} width={380}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <ModalTitle className="vc-modal__title">Save as system actor</ModalTitle>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 500, color: 'var(--fg-2)' }}>
            Name
            <input type="text" className="actor-picker__name-input" placeholder="e.g. Mia" value={systemActorForm.name} onChange={e => setSystemActorForm(f => ({ ...f, name: e.target.value }))} autoFocus />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 500, color: 'var(--fg-2)' }}>
            Gender
            <select className="actor-picker__name-input" value={systemActorForm.gender} onChange={e => setSystemActorForm(f => ({ ...f, gender: e.target.value }))}>
              <option value="female">Female</option>
              <option value="male">Male</option>
            </select>
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 500, color: 'var(--fg-2)' }}>
            Age range
            <select className="actor-picker__name-input" value={systemActorForm.age_range} onChange={e => setSystemActorForm(f => ({ ...f, age_range: e.target.value }))}>
              <option value="18-25">18-25</option>
              <option value="25-35">25-35</option>
              <option value="35+">35+</option>
            </select>
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 500, color: 'var(--fg-2)' }}>
            Niche
            <select className="actor-picker__name-input" value={systemActorForm.vertical} onChange={e => setSystemActorForm(f => ({ ...f, vertical: e.target.value }))}>
              <option value="beauty">Beauty</option>
              <option value="fitness">Fitness</option>
              <option value="fashion">Fashion</option>
              <option value="professional">Professional</option>
            </select>
          </label>
          <div className="vc-modal__actions">
            <button type="button" className="vc-modal__btn vc-modal__btn--ghost" onClick={() => setSystemActorAsset(null)}>Cancel</button>
            <button type="button" className="vc-modal__btn vc-modal__btn--primary" onClick={submitSystemActor} disabled={systemActorSaving || !systemActorForm.name}>
              {systemActorSaving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </div>
      </Modal>

      {/* ── Activation handoff setup modal ── */}
      <StudioSetupModal
        open={setupPhase !== null}
        phase={setupPhase ?? 'script'}
        onRetry={() => {
          const record = readHandoff();
          if (record) void runHandoffSetup(record);
          else setSetupPhase(null);
        }}
        onSkip={() => {
          clearHandoff();
          setSetupPhase(null);
        }}
      />
    </>
  );
}
