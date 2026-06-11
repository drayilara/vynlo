'use client';

import type { FormsState } from '@/app/(app)/studio/_lib/types';
import {
  IMAGE_TOOLS,
  VIDEO_TOOLS,
  MEDIA_TABS,
} from '@/app/(app)/studio/_lib/data';
import { IoReturnUpBackSharp } from 'react-icons/io5';
import { Icon } from '../ui/Icon';
import { getCreditRate, getCreditCost, formatCreditLabel } from '@/app/(app)/studio/_lib/credit-config';
import { resolveImageModel } from '@/app/(app)/studio/_lib/model-config';
import { useStudio } from '@/app/(app)/studio/_lib/studio-context';
import { ImageCreateForm } from './ImageCreateForm';
import { VideoCreateForm } from './VideoCreateForm';
import { VideoLipSyncForm } from './VideoLipSyncForm';
import { ImageRemixForm } from './ImageRemixForm';
import { ToolGrid } from '../ui/ToolGrid';
import { GenerationCounter } from '../ui/GenerationCounter';

interface ToolPanelProps {
  media: string;
  editTool: string | null;
  setEditTool: (t: string | null) => void;
  forms: FormsState;
  setForm: (key: string, patch: any) => void;
  onGenerate: () => void;
  submitting?: boolean;
  numGenerations: number;
  onNumGenerationsChange: (n: number) => void;
  maxGenerations: number;
  isFirstVideo?: boolean;
  freeTrialActive?: boolean;
  onLockedModelClick?: (modelId: string) => void;
  /** One-time attention pulse on the Generate button (post-setup handoff) */
  ctaPulse?: boolean;
}

export function ToolPanel({
  media,
  editTool,
  setEditTool,
  forms,
  setForm,
  onGenerate,
  submitting = false,
  numGenerations,
  onNumGenerationsChange,
  maxGenerations,
  isFirstVideo,
  freeTrialActive,
  onLockedModelClick,
  ctaPulse = false,
}: ToolPanelProps) {
  const { isMobile, setMedia } = useStudio();
  const isImage = media === 'image';
  const title = isImage ? 'Image studio' : 'Video studio';
  const showGrid = !editTool;

  // Active form + cost
  let body: React.ReactNode = null;
  let ctaCostLabel = '';
  let ctaIcon = 'auto_awesome';
  let formTitle: string | null = null;

  if (isImage && editTool === 'create') {
    body = <ImageCreateForm state={forms.imageCreate} set={(p) => setForm('imageCreate', p)} freeTrialActive={freeTrialActive} onLockedModelClick={onLockedModelClick} />;
    const modelId = resolveImageModel(forms.imageCreate.model);
    const { mode, rate, surcharge } = getCreditRate(modelId, 'image.create', { resolution: forms.imageCreate.controls.resolution as string, quality: forms.imageCreate.controls.quality as string });
    ctaCostLabel = formatCreditLabel(mode, rate * numGenerations, surcharge);
    formTitle = 'Create image';
  } else if (isImage && editTool === 'remix') {
    body = <ImageRemixForm state={forms.remix} set={(p) => setForm('remix', p)} freeTrialActive={freeTrialActive} onLockedModelClick={onLockedModelClick} />;
    const modelId = resolveImageModel(forms.remix.model);
    const { mode, rate, surcharge } = getCreditRate(modelId, 'image.edit', { resolution: forms.remix.controls.resolution as string, quality: forms.remix.controls.quality as string });
    ctaCostLabel = formatCreditLabel(mode, rate * numGenerations, surcharge);
    ctaIcon = 'auto_awesome_mosaic';
    formTitle = 'Edit image';
  } else if (!isImage && editTool === 'create' && forms.videoCreate) {
    const vc = forms.videoCreate;
    body = <VideoCreateForm state={vc} set={(p) => setForm('videoCreate', p)} isFirstVideo={isFirstVideo} freeTrialActive={freeTrialActive} onLockedModelClick={onLockedModelClick} />;
    const totalCost = getCreditCost(vc.model || 'seedance2', 'video', { quality: vc.quality, draft: vc.draftMode, duration: vc.duration, firstVideo: isFirstVideo });
    ctaCostLabel = `${totalCost * numGenerations} credits`;
    formTitle = 'Create video';
    ctaIcon = 'videocam';
  } else if (!isImage && editTool === 'lipsync') {
    body = <VideoLipSyncForm state={forms.lipsync} set={(p) => setForm('lipsync', p)} isFirstVideo={isFirstVideo} freeTrialActive={freeTrialActive} onLockedModelClick={onLockedModelClick} />;
    const { mode, rate, surcharge } = getCreditRate(forms.lipsync.model || 'seedance2', 'lipsync', { resolution: forms.lipsync.resolution, draft: forms.lipsync.draftMode, firstVideo: isFirstVideo });
    ctaCostLabel = formatCreditLabel(mode, rate, surcharge);
    formTitle = 'Lip sync';
    ctaIcon = 'record_voice_over';
  } else if (showGrid) {
    const tools = isImage ? IMAGE_TOOLS : VIDEO_TOOLS;
    body = (
      <>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginBottom: 4 }}>
          <div className="tool__grid-heading">
            What do you want to make?
          </div>
        </div>
        <ToolGrid tools={tools} onPick={setEditTool} />
      </>
    );
  }

  return (
    <section className="tool">
      <div className="tool__header">
        {isMobile && (
          <div className="tool__media-switcher">
            {MEDIA_TABS.map((t) => (
              <button
                key={t.id}
                className="tool__media-switcher-btn"
                data-active={media === t.id || undefined}
                onClick={() => setMedia(t.id)}
                type="button"
              >
                <Icon name={t.icon} />
                {t.label}
              </button>
            ))}
          </div>
        )}
        <div className="tool__title-row">
          <div className="tool__title">
            <Icon name={isImage ? 'image' : 'movie'} />
            {title}
          </div>
        </div>
      </div>

      <div className="tool__body fade-in" key={`${media}-${editTool}`}>
        {editTool && (
          <>
            <button
              className="tool__back"
              onClick={() => setEditTool(null)}
              type="button"
            >
              <IoReturnUpBackSharp size={16} /> Back
            </button>
            {formTitle && (
              <div className="tool__form-title">{formTitle}</div>
            )}
          </>
        )}
        {body}
      </div>

      {!showGrid && (
        <div className="tool__footer">
          <GenerationCounter
            value={numGenerations}
            onChange={onNumGenerationsChange}
            min={1}
            max={maxGenerations}
          />
          <div className="tool__cta-wrap">
            <button className={`btn-primary${ctaPulse ? ' btn-primary--pulse' : ''}`} onClick={onGenerate} type="button" disabled={submitting}>
              {submitting ? (
                <Icon name="progress_activity" className="spin" />
              ) : (
                <>
                  <span>Generate</span>
                  <span className="btn-primary__sep">|</span>
                  <span className="btn-primary__cost">{ctaCostLabel}</span>
                </>
              )}
            </button>
          </div>
          {isFirstVideo && !isImage && editTool && (
            <div className="tool__discount-note">70% off · first video</div>
          )}
        </div>
      )}
    </section>
  );
}
