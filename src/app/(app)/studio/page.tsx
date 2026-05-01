'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import type { Asset } from './_lib/types';
import type { JobRow } from '@/lib/job-engine/types';
import { useStudio } from './_lib/studio-context';
import { useAssetPipe } from './_lib/use-asset-pipe';
import { useAuth } from '@/lib/auth/AuthProvider';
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
import { AudioModelMismatchModal } from './_components/modal/AudioModelMismatchModal';
import { DraftQualityMismatchModal } from './_components/modal/DraftQualityMismatchModal';
import { getModelCaps } from './_lib/video-utils';
import { useToast } from '@/lib/toast';
import { refreshWalletCache } from './_lib/use-wallet';
import { useStudioFormStore } from '@/lib/stores/studio-form-store';
import { ToolPanel } from './_components/tool/ToolPanel';
import { Output } from './_components/output/Output';
import { useBillingModal } from '@/lib/billing/use-billing-modal';
import { BuyCreditsModal } from './_components/billing/BuyCreditsModal';
import { PlanSelectionModal } from './_components/billing/PlanSelectionModal';

export default function StudioPage() {
  const { collapsed, media } = useStudio();
  const { user, openAuthModal } = useAuth();
  const { showToast } = useToast();
  const { submitJob } = useSubmitJob();
  const { history, hasMore, loading: historyLoading, loadMore, refresh: refreshHistory, removeItem: removeHistoryItem } = useJobHistory();
  const { activeJobs, track: trackJob, dismiss: dismissJob } = useActiveJobs({
    onCreditRefund: (credits) => {
      showToast(`We have refunded ${credits} credits`, 'success');
      refreshWalletCache();
    },
    onJobCompleted: () => refreshHistory(),
  });
  const showResultsRef = useRef<(() => void) | null>(null);
  const billing = useBillingModal();
  const { checkAndGenerate } = billing;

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
  const TOOL_MIN = 320;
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
        modelId = f.imageCreate.model === 'auto' ? 'nano-banana-2' : f.imageCreate.model;
        tool = 'image.create';
        prompt = f.imageCreate.prompt;
        payload = buildImageCreatePayload(modelId, f.imageCreate);
      } else if (media === 'image' && editTool === 'remix') {
        modelId = f.remix.model === 'auto' ? 'nano-banana-2' : f.remix.model;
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
        creditCost = getCreditCost(modelId, 'video', { quality: f.videoCreate.quality, draft: f.videoCreate.draftMode, duration: f.videoCreate.duration });
      } else if (tool === 'video.lipsync') {
        creditCost = getCreditCost(modelId, 'lipsync', { resolution: f.lipsync.resolution, draft: f.lipsync.draftMode, duration: f.lipsync.audioConfig?.duration });
      }

      const jobInput = { tool, model_id: vendorModelId, vendor, prompt, payload, result_type: kind, credit_cost: creditCost };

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
    } finally {
      setSubmitting(false);
    }
  }, [media, editTool, numGenerations, submitJob, trackJob, showToast]);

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

  // Gate generate behind auth + billing + switch to results pane
  const handleGenerate = useCallback(() => {
    if (!user) {
      openAuthModal();
      return;
    }
    showResultsRef.current?.();
    // creditCost is computed inside generate(), but we need it for the gate.
    // Read it from the form store directly (same pattern as generate()).
    const f = useStudioFormStore.getState().forms;
    let cost = 0;
    if (media === 'image') {
      const ctrl = editTool === 'remix' ? f.remix.controls : f.imageCreate.controls;
      const mid = editTool === 'remix'
        ? (f.remix.model === 'auto' ? 'nano-banana-2' : f.remix.model)
        : (f.imageCreate.model === 'auto' ? 'nano-banana-2' : f.imageCreate.model);
      cost = getCreditCost(mid, editTool === 'remix' ? 'image.remix' : 'image.create', { resolution: ctrl.resolution as string, quality: ctrl.quality as string });
    } else if (editTool === 'create') {
      cost = getCreditCost(f.videoCreate.model || 'seedance2', 'video', { quality: f.videoCreate.quality, draft: f.videoCreate.draftMode, duration: f.videoCreate.duration });
    } else if (editTool === 'lipsync') {
      cost = getCreditCost(f.lipsync.model || 'seedance2', 'lipsync', { resolution: f.lipsync.resolution, draft: f.lipsync.draftMode, duration: f.lipsync.audioConfig?.duration });
    }
    checkAndGenerate(cost * numGenerations, generate);
  }, [user, openAuthModal, generate, media, editTool, checkAndGenerate, numGenerations]);

  // Derive mismatch modal data during render (rerender-derived-state-no-effect)
  const mismatchCurrentModel = mismatch ? MODELS_LIPSYNC.find(m => m.id === mismatch.modelId) : undefined;
  const mismatchCompatibleModels = mismatch
    ? MODELS_LIPSYNC.filter(m => getCompatibleModelIds(mismatch.audioDuration).includes(m.id))
    : [];

  return (
    <>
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
        maxGenerations={genLimits.max}
      />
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
        showResultsRef={showResultsRef}
      />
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
    </>
  );
}
