'use client';

import { useState, useRef, useMemo, useCallback, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/lib/auth/AuthProvider';

/* ── Ad card placeholder data ── */
const AD_CARDS = [
  {
    vertical: 'Fragrance',
    hook: '"One spray and they won\'t stop asking what you\'re wearing"',
    label: 'PERFUME AD',
  },
  {
    vertical: 'Sneakers',
    hook: '"These sold out in 11 minutes. Here\'s why."',
    label: 'SNEAKER DROP',
  },
  {
    vertical: 'Supplements',
    hook: '"I replaced my pre-workout with this — here\'s what happened"',
    label: 'SUPPLEMENT AD',
  },
  {
    vertical: 'Beauty',
    hook: '"My followers thought I got work done. It\'s just this serum."',
    label: 'SKINCARE AD',
  },
];

/* ── Progress steps ── */
const STEPS = ['Account', 'Access', 'Studio'];

function ProgressBar({ activeStep }: { activeStep: number }) {
  return (
    <div className="signup__progress">
      {STEPS.map((step, i) => (
        <div key={step} className="signup__progress-step" data-active={i === activeStep || undefined}>
          <span className="signup__progress-dot" />
          <span className="signup__progress-label">{step}</span>
          {i < STEPS.length - 1 && <span className="signup__progress-line" />}
        </div>
      ))}
    </div>
  );
}

/* ── Google icon SVG ── */
function GoogleIcon() {
  return (
    <svg className="signup__google-icon" viewBox="0 0 24 24" width="18" height="18">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </svg>
  );
}

export default function SignUpPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAuthenticated, isLoading } = useAuth();

  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const loadingRef = useRef(false);
  const googleLoadingRef = useRef(false);

  const supabase = useMemo(() => createClient(), []);

  // Redirect authenticated users away
  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.replace('/');
    }
  }, [isLoading, isAuthenticated, router]);

  // Show auth error from callback redirect
  useEffect(() => {
    const authError = searchParams.get('auth_error');
    if (authError) {
      const messages: Record<string, string> = {
        exchange_failed: 'Sign-in failed. Please try again.',
        invalid_type: 'Invalid sign-in link. Please request a new one.',
        verify_failed: 'The magic link has expired or is invalid. Please try again.',
        workspace_failed: 'Account setup failed. Please try again or contact support.',
        invalid_callback: 'Invalid sign-in attempt. Please try again.',
      };
      setError(messages[authError] || 'Something went wrong. Please try again.');
    }
  }, [searchParams]);

  const handleMagicLink = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || loadingRef.current) return;

    loadingRef.current = true;
    setLoading(true);
    setError('');

    try { localStorage.setItem('vynlo-auth-method', 'email'); } catch {}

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

    try { localStorage.setItem('vynlo-auth-method', 'google'); } catch {}

    const { error: authError } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/api/auth/callback`,
      },
    });

    // Only reset state on error — if successful, the browser is mid-redirect
    if (authError) {
      googleLoadingRef.current = false;
      setGoogleLoading(false);
      setError(authError.message);
    }
  }, [supabase]);

  // Show nothing while checking auth state (prevents flash)
  if (isLoading || isAuthenticated) {
    return <div className="signup" />;
  }

  return (
    <div className="signup">
      {/* ── Left panel: auth form (fixed, no scroll) ── */}
      <div className="signup__left">
        <div className="signup__left-inner">
          <span className="signup__logo font-display font-bold">
            V<span style={{ color: 'var(--accent)' }}>y</span>nlo
          </span>

          <ProgressBar activeStep={0} />

          <div className="signup__heading-group">
            <h1 className="signup__heading">Create your account</h1>
            <p className="signup__subheading">Your first ad is 2 steps away.</p>
          </div>

          {sent ? (
            <div className="signup__sent">
              <span className="material-symbols-outlined signup__sent-icon">mark_email_read</span>
              <p className="signup__sent-text">
                We sent a magic link to <strong>{email}</strong>
              </p>
              <p className="signup__sent-hint">
                Click the link in your email to continue.
              </p>
              <button
                type="button"
                className="signup__resend"
                onClick={() => { setSent(false); setError(''); }}
              >
                Use a different email
              </button>
            </div>
          ) : (
            <>
              <button
                type="button"
                className="signup__google-btn"
                onClick={handleGoogle}
                disabled={googleLoading}
              >
                <GoogleIcon />
                {googleLoading ? 'Redirecting...' : 'Continue with Google'}
              </button>

              <div className="signup__divider">
                <span>or</span>
              </div>

              <form onSubmit={handleMagicLink} className="signup__form">
                <label className="signup__label" htmlFor="signup-email">
                  Email address
                </label>
                <input
                  id="signup-email"
                  type="email"
                  className="signup__input"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoFocus
                  required
                />
                <button
                  type="submit"
                  className="signup__submit"
                  disabled={loading || !email.trim()}
                >
                  {loading ? 'Sending...' : 'Continue with email'}
                </button>
              </form>
            </>
          )}

          {error ? (
            <p className="signup__error">{error}</p>
          ) : null}

          <div className="signup__trust">
            <span className="material-symbols-outlined signup__trust-icon">lock</span>
            <span>No credit card yet</span>
            <span className="signup__trust-sep" />
            <span className="material-symbols-outlined signup__trust-icon">bolt</span>
            <span>Instant access</span>
          </div>

          <p className="signup__switch">
            Already have an account?{' '}
            <Link href="/signin">Sign in</Link>
          </p>
        </div>
      </div>

      {/* ── Right panel: social proof (scrollable cards, fixed stats) ── */}
      <div className="signup__right">
        <div className="signup__cards-scroll">
          <div className="signup__cards">
            {AD_CARDS.map((card) => (
              <div key={card.vertical} className="signup__card">
                <div className="signup__card-preview">
                  <span className="material-symbols-outlined signup__card-icon">play_circle</span>
                </div>
                <div className="signup__card-body">
                  <span className="signup__card-label">{card.label}</span>
                  <p className="signup__card-hook">{card.hook}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
