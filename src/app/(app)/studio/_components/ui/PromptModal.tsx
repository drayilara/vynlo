'use client';

import { useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from './Icon';

interface PromptModalProps {
  value: string;
  onChange: (v: string) => void;
  maxChars?: number;
  charCount?: number;
  charHint?: string;
  charColor?: string;
  onClose: () => void;
}

export function PromptModal({ value, onChange, maxChars, charCount, charHint, charColor, onClose }: PromptModalProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const ta = textareaRef.current;
    if (ta) {
      ta.focus();
      ta.selectionStart = ta.selectionEnd = ta.value.length;
    }
  }, []);

  const onKey = useCallback((e: KeyboardEvent) => {
    if (e.key === 'Escape') onClose();
  }, [onClose]);

  useEffect(() => {
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onKey]);

  return createPortal(
    <div className="prompt-modal-overlay" onClick={onClose}>
      <div className="prompt-modal" onClick={e => e.stopPropagation()}>
        <div className="prompt-modal__header">
          <div className="prompt-modal__title">
            <Icon name="edit_note" />
            <span>Edit prompt</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {charHint && (
              <span className="prompt-modal__counter" style={charColor ? { color: charColor } : undefined}>
                {charHint}
              </span>
            )}
            <button type="button" className="prompt-modal__close" onClick={onClose} title="Close (Esc)" aria-label="Close">
              <Icon name="close" />
            </button>
          </div>
        </div>

        <textarea
          ref={textareaRef}
          className="prompt-modal__textarea"
          value={value}
          onChange={e => onChange(e.target.value)}
          maxLength={maxChars}
          placeholder="Describe what you want to create..."
        />

        <div className="prompt-modal__footer">
          <button type="button" className="prompt-modal__done" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
