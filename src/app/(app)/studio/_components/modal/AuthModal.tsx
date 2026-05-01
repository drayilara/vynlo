'use client';

import { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Icon } from '@/app/(app)/studio/_components/ui/Icon';

interface AuthModalProps {
  onClose: () => void;
}

export function AuthModal({ onClose }: AuthModalProps) {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  // Refs for loading guards — keeps callbacks stable
  const loadingRef = useRef(false);
  const googleLoadingRef = useRef(false);

  const supabase = useMemo(() => createClient(), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleMagicLink = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || loadingRef.current) return;

    loadingRef.current = true;
    setLoading(true);
    setError('');

    const { error: authError } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: {
        emailRedirectTo: `${window.location.origin}/api/auth/callback`,
      },
    });

    loadingRef.current = false;
    setLoading(false);

    if (authError) {
      setError(authError.message);
      return;
    }

    setSent(true);
  }, [email, supabase]);

  const handleGoogle = useCallback(async () => {
    if (googleLoadingRef.current) return;

    googleLoadingRef.current = true;
    setGoogleLoading(true);
    setError('');

    const { error: authError } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/api/auth/callback`,
      },
    });

    // If we reach here, the redirect didn't happen
    googleLoadingRef.current = false;
    setGoogleLoading(false);

    if (authError) {
      setError(authError.message);
    } else {
      setError('Google sign-in did not redirect. Please try again.');
    }
  }, [supabase]);

  return (
    <div className="auth-overlay" onClick={onClose}>
      <div className="auth-modal" onClick={(e) => e.stopPropagation()}>
        <button className="auth-modal__close" onClick={onClose} type="button" title="Close">
          <Icon name="close" />
        </button>

        <div className="auth-modal__header">
          <span className="auth-modal__logo font-display font-bold text-xl tracking-tighter">
            V<span style={{ color: 'var(--accent)' }}>y</span>nlo
          </span>
          {sent ? (
            <p className="auth-modal__subtitle">Check your email</p>
          ) : (
            <p className="auth-modal__subtitle">Sign in to start generating</p>
          )}
        </div>

        {sent ? (
          <div className="auth-modal__sent">
            <div className="auth-modal__sent-icon">
              <Icon name="mark_email_read" />
            </div>
            <p className="auth-modal__sent-text">
              We sent a magic link to <strong>{email}</strong>
            </p>
            <p className="auth-modal__sent-hint">
              Click the link in your email to sign in. You can close this modal.
            </p>
            <button
              type="button"
              className="auth-modal__resend"
              onClick={() => { setSent(false); setError(''); }}
            >
              Use a different email
            </button>
          </div>
        ) : (
          <>
            <form onSubmit={handleMagicLink} className="auth-modal__form">
              <label className="auth-modal__label" htmlFor="auth-email">
                Email address
              </label>
              <input
                id="auth-email"
                type="email"
                className="auth-modal__input"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoFocus
                required
              />
              <button
                type="submit"
                className="auth-modal__submit"
                disabled={loading || !email.trim()}
              >
                {loading ? 'Sending...' : 'Send magic link'}
              </button>
            </form>

            <div className="auth-modal__divider">
              <span>or</span>
            </div>

            <button
              type="button"
              className="auth-modal__google"
              onClick={handleGoogle}
              disabled={googleLoading}
            >
              <svg className="auth-modal__google-icon" viewBox="0 0 24 24" width="18" height="18">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
              </svg>
              {googleLoading ? 'Redirecting...' : 'Continue with Google'}
            </button>
          </>
        )}

        {error && (
          <p className="auth-modal__error">{error}</p>
        )}
      </div>
    </div>
  );
}
