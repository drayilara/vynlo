'use client';

import { useState } from 'react';
import { Icon } from '../../ui/Icon';

type ScriptMode = 'choose' | 'assist' | 'manual';

interface StepVideoProps {
  selectedImage: string;
  script: string;
  onScriptChange: (script: string) => void;
  generating: boolean;
  videoUrl: string | null;
}

const MOCK_GENERATED_SCRIPT =
  "Hold the product up close to camera, smile naturally, and say: 'This is the one thing I actually use every morning — and I wish I'd found it sooner.' End with a slow product reveal to camera.";

export function StepVideo({ selectedImage, script, onScriptChange, generating, videoUrl }: StepVideoProps) {
  const [mode, setMode] = useState<ScriptMode>('choose');
  const [productName, setProductName] = useState('');

  if (generating) {
    return (
      <div>
        <div className="activation__label">Almost there</div>
        <div className="activation__title">Creating your video...</div>
        <div className="activation__subtitle">
          This usually takes a minute or two. Hang tight.
        </div>
        <div className="activation__generating">
          <Icon name="hourglass_top" />
          <span>Generating your video...</span>
        </div>
      </div>
    );
  }

  if (videoUrl) {
    return (
      <div>
        <div className="activation__label">Your ad is ready</div>
        <div className="activation__title">Your video is ready</div>
        <div className="activation__subtitle">
          Your first UGC ad is done. Head to Studio to download, edit, or create more.
        </div>
        <div className="activation__video-preview">
          <video src={videoUrl} controls autoPlay muted playsInline />
        </div>
      </div>
    );
  }

  if (mode === 'choose') {
    return (
      <div>
        <div className="activation__label">Step 5</div>
        <div className="activation__title">Create your video</div>
        <div className="activation__subtitle">
          How would you like to add a script for your video?
        </div>

        <div className="activation__choice-grid">
          <button
            type="button"
            className="activation__choice-card"
            onClick={() => {
              // TODO: use product image, actor, and image script context to generate via API
              onScriptChange(MOCK_GENERATED_SCRIPT);
              setMode('assist');
            }}
          >
            <Icon name="auto_awesome" />
            <span className="activation__choice-title">Help me create a script</span>
            <span className="activation__choice-desc">We&apos;ll generate one based on your product</span>
          </button>
          <button
            type="button"
            className="activation__choice-card"
            onClick={() => setMode('manual')}
          >
            <Icon name="edit_note" />
            <span className="activation__choice-title">I&apos;ll write it myself</span>
            <span className="activation__choice-desc">Type your own script from scratch</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="activation__label">Step 5</div>
      <div className="activation__title">Create your video</div>
      <div className="activation__subtitle">
        {mode === 'assist'
          ? "Here's your script. Feel free to edit it."
          : "Write a script for your video."}
      </div>

      <input
        type="text"
        className="activation__product-name"
        value={productName}
        onChange={e => setProductName(e.target.value)}
        placeholder="Product name (optional)"
      />

      <textarea
        className="activation__script-box"
        value={script}
        onChange={e => onScriptChange(e.target.value)}
        rows={5}
        placeholder="e.g. Hold the product up, smile at camera and say: 'This changed my morning routine — I use it every single day.'"
      />

      {mode === 'assist' && (
        <div className="activation__script-actions">
          <button
            type="button"
            className="activation__script-btn"
            onClick={() => onScriptChange(MOCK_GENERATED_SCRIPT)}
          >
            <Icon name="refresh" />
            <span>Regenerate</span>
          </button>
        </div>
      )}
    </div>
  );
}
