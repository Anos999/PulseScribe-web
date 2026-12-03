'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { createBrowserClient } from '@/lib/supabase';
import type { Session } from '@supabase/supabase-js';

type AuthView = 'signin' | 'magic_link_sent' | 'handoff';
type AuthMethod = 'magic_link' | 'google' | null;

const PROTOCOL_SCHEME = 'scribeglide';
const CODE_CHALLENGE_PATTERN = /^[A-Za-z0-9_-]{43}$/;

export default function AuthPage() {
  const [view, setView] = useState<AuthView>('signin');
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [activeMethod, setActiveMethod] = useState<AuthMethod>(null);
  const [handoffCode, setHandoffCode] = useState<string | null>(null);
  const handoffStartedRef = useRef(false);
  const supabase = createBrowserClient();

  useEffect(() => {
    const codeChallenge = new URLSearchParams(window.location.search).get('code_challenge');
    if (!codeChallenge || !CODE_CHALLENGE_PATTERN.test(codeChallenge)) {
      setErrorMessage('Start sign-in from PulseScribe Desktop to securely link your account.');
      return;
    }

    async function initiateDesktopHandoff(session: Session) {
      if (handoffStartedRef.current) return;
      handoffStartedRef.current = true;
      setView('handoff');

      try {
        const response = await fetch('/api/auth/desktop-handoff', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${session.access_token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            codeChallenge,
            refreshToken: session.refresh_token,
          }),
          cache: 'no-store',
        });

        if (!response.ok) {
          throw new Error('Secure desktop sign-in failed. Please try signing in again.');
        }

        const payload: {
          code?: unknown;
          accessToken?: unknown;
          refreshToken?: unknown;
        } = await response.json();
        if (
          typeof payload.code !== 'string' ||
          !/^[A-Za-z0-9_-]{43}$/.test(payload.code) ||
          typeof payload.accessToken !== 'string' ||
          typeof payload.refreshToken !== 'string'
        ) {
          throw new Error('The server returned an invalid desktop sign-in code.');
        }

        const { error: sessionError } = await supabase.auth.setSession({
          access_token: payload.accessToken,
          refresh_token: payload.refreshToken,
        });
        if (sessionError) {
          throw new Error('The refreshed sign-in session could not be saved.');
        }

        setHandoffCode(payload.code);
        const deepLink = new URL(`${PROTOCOL_SCHEME}://auth`);
        deepLink.searchParams.set('code', payload.code);
        window.location.href = deepLink.toString();
      } catch (error) {
        handoffStartedRef.current = false;
        setView('signin');
        setErrorMessage(
          error instanceof Error ? error.message : 'Secure desktop sign-in could not be completed.'
        );
      }
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session: Session | null) => {
        if (session?.refresh_token) {
          void initiateDesktopHandoff(session);
        }
      }
    );

    void supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.refresh_token) {
        void initiateDesktopHandoff(session);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
    // Supabase's listener and getSession share this one-time handoff closure.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function getDesktopCodeChallenge(): string | null {
    const codeChallenge = new URLSearchParams(window.location.search).get('code_challenge');
    return codeChallenge && CODE_CHALLENGE_PATTERN.test(codeChallenge) ? codeChallenge : null;
  }

  function getAuthRedirectUri(): string {
    const redirect = new URL('/auth', window.location.origin);
    const codeChallenge = getDesktopCodeChallenge();
    if (codeChallenge && CODE_CHALLENGE_PATTERN.test(codeChallenge)) {
      redirect.searchParams.set('code_challenge', codeChallenge);
    }
    return redirect.toString();
  }

  async function handleMagicLink(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!email.trim()) return;
    if (!getDesktopCodeChallenge()) {
      setErrorMessage('Start sign-in from PulseScribe Desktop to securely link your account.');
      return;
    }

    setIsSubmitting(true);
    setActiveMethod('magic_link');
    setErrorMessage(null);

    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim().toLowerCase(),
      options: {
        emailRedirectTo: getAuthRedirectUri(),
        shouldCreateUser: true,
      },
    });

    setIsSubmitting(false);
    setActiveMethod(null);

    if (error) {
      setErrorMessage(error.message);
      return;
    }

    setView('magic_link_sent');
  }

  async function handleGoogleOAuth() {
    const redirectTo = getAuthRedirectUri();
    if (!getDesktopCodeChallenge()) {
      setErrorMessage('Start sign-in from PulseScribe Desktop to securely link your account.');
      return;
    }

    setIsSubmitting(true);
    setActiveMethod('google');
    setErrorMessage(null);

    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo,
        queryParams: {
          access_type: 'offline',
          prompt: 'consent',
        },
      },
    });

    if (error) {
      setIsSubmitting(false);
      setActiveMethod(null);
      setErrorMessage(error.message);
    }
    // On success: browser is redirected to Google → then back to /auth
    // The onAuthStateChange listener handles the rest
  }

  // ── Render: Desktop handoff animation ──────────────────────────────────────
  if (view === 'handoff') {
    return (
      <AuthShell>
        <div className="flex flex-col items-center gap-6 py-4 text-center">
          {/* Animated cryptographic handoff indicator */}
          <div className="relative flex h-20 w-20 items-center justify-center">
            {/* Outer spinning ring */}
            <div className="absolute inset-0 animate-spin-slow rounded-full border-2 border-transparent border-t-cyan-400 border-r-indigo-500" />
            {/* Middle pulsing ring */}
            <div className="absolute inset-2 animate-pulse-slow rounded-full border border-indigo-400/30" />
            {/* Inner lock icon */}
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-cyan-400/20 to-indigo-500/20">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="url(#lockGrad)"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <defs>
                  <linearGradient id="lockGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#22D3EE" />
                    <stop offset="100%" stopColor="#6366F1" />
                  </linearGradient>
                </defs>
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
            </div>
          </div>

          <div>
            <p className="mb-1 text-[16px] font-semibold text-white/90">
              Cryptographic handoff in progress
            </p>
            <p className="text-[13px] text-white/45">
              Transferring your authenticated session to PulseScribe Desktop
            </p>
          </div>

          {/* Token flow visualization */}
          <div className="w-full rounded-xl border border-white/[0.06] bg-elevated p-4">
            <div className="mb-3 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-widest text-white/25">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-cyan-400" />
              Session Transfer Log
            </div>
            <div className="space-y-1.5 font-mono text-[11px]">
              <LogLine text="✓ Supabase OAuth session established" color="text-success" delay={0} />
              <LogLine text="✓ One-time handoff code created" color="text-success" delay={300} />
              <LogLine text="✓ PKCE proof bound to this desktop session" color="text-success" delay={600} />
              <LogLine text="→ Dispatching to scribeglide:// protocol" color="text-cyan-300" delay={900} />
              <LogLine text="⟳ Waiting for desktop client..." color="text-white/40" delay={1200} />
            </div>
          </div>

          <p className="text-[12px] text-white/35">
            {handoffCode
              ? 'If PulseScribe Desktop did not open, return to the app and start sign-in again.'
              : 'Creating a secure, short-lived sign-in code…'}
          </p>
        </div>
      </AuthShell>
    );
  }

  // ── Render: Magic link sent confirmation ───────────────────────────────────
  if (view === 'magic_link_sent') {
    return (
      <AuthShell>
        <div className="flex flex-col items-center gap-5 py-4 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-success/15 ring-1 ring-success/25">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
              <polyline points="22,6 12,13 2,6" />
            </svg>
          </div>
          <div>
            <p className="mb-1.5 text-[16px] font-semibold text-white/90">Check your inbox</p>
            <p className="text-[13px] text-white/45">
              We sent a magic link to{' '}
              <span className="font-medium text-white/70">{email}</span>.
              <br />
              Click the link — it will complete sign in and open PulseScribe.
            </p>
          </div>
          <div className="w-full rounded-xl border border-white/[0.06] bg-elevated px-4 py-3 text-left">
            <p className="mb-1 text-[11px] font-semibold text-white/30">What happens next</p>
            <ol className="space-y-1 text-[12px] text-white/45">
              <li>1. Click the link in your email</li>
              <li>2. Your browser confirms authentication</li>
              <li>3. PulseScribe Desktop opens automatically</li>
              <li>4. Your plan is activated — you&apos;re in</li>
            </ol>
          </div>
          <button
            type="button"
            onClick={() => { setView('signin'); setErrorMessage(null); }}
            className="text-[12px] text-white/35 transition hover:text-white/65"
          >
            ← Use a different email
          </button>
        </div>
      </AuthShell>
    );
  }

  // ── Render: Sign in form ───────────────────────────────────────────────────
  return (
    <AuthShell>
      <div className="mb-6 text-center">
        <p className="mb-1 text-[15px] font-semibold text-white/85">
          Sign in to PulseScribe
        </p>
        <p className="text-[13px] text-white/40">
          Authenticate once — your desktop app stays signed in.
        </p>
      </div>

      {errorMessage && (
        <div className="mb-4 rounded-lg border border-danger/20 bg-danger/10 px-4 py-3 text-[12px] text-danger">
          {errorMessage}
        </div>
      )}

      {/* Google OAuth */}
      <button
        type="button"
        onClick={() => void handleGoogleOAuth()}
        disabled={isSubmitting}
        className="mb-3 flex w-full items-center justify-center gap-3 rounded-xl border border-white/[0.1] bg-white/[0.05] px-4 py-3 text-[14px] font-medium text-white/80 transition hover:bg-white/[0.09] hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
      >
        {activeMethod === 'google' ? (
          <Spinner />
        ) : (
          <GoogleIcon />
        )}
        Continue with Google
      </button>

      {/* Divider */}
      <div className="my-4 flex items-center gap-3">
        <div className="h-px flex-1 bg-white/[0.07]" />
        <span className="text-[11px] text-white/25">or email</span>
        <div className="h-px flex-1 bg-white/[0.07]" />
      </div>

      {/* Magic Link form */}
      <form onSubmit={(e) => void handleMagicLink(e)} className="space-y-3">
        <div>
          <label htmlFor="email" className="mb-1.5 block text-[11px] font-medium text-white/40">
            Email address
          </label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
            required
            autoComplete="email"
            className="block w-full rounded-xl border border-white/[0.08] bg-white/[0.04] px-4 py-3 text-[14px] text-white/85 placeholder-white/20 outline-none transition focus:border-indigo-400/50 focus:ring-1 focus:ring-indigo-400/20 disabled:opacity-50"
          />
        </div>
        <button
          type="submit"
          disabled={isSubmitting || !email.trim()}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-indigo-500 py-3 text-[14px] font-semibold text-white shadow-glow-indigo transition hover:opacity-90 hover:shadow-glow-cyan disabled:cursor-not-allowed disabled:opacity-50"
        >
          {activeMethod === 'magic_link' ? <Spinner /> : null}
          {activeMethod === 'magic_link' ? 'Sending link…' : 'Send magic link'}
        </button>
      </form>

      {/* Footer note */}
      <p className="mt-5 text-center text-[11px] text-white/25">
        By signing in you agree to our{' '}
        <a href="/terms" className="underline transition hover:text-white/55">Terms</a>{' '}
        and{' '}
        <a href="/privacy" className="underline transition hover:text-white/55">Privacy Policy</a>.
      </p>
    </AuthShell>
  );
}

/* ── Shared layout shell ────────────────────────────────────────────────────── */
function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-screen items-center justify-center bg-base px-4 py-16">
      {/* Background glow */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute left-1/2 top-0 h-[500px] w-[500px] -translate-x-1/2 -translate-y-1/4 rounded-full bg-indigo-500/[0.10] blur-[100px]" />
      </div>

      <div className="relative z-10 w-full max-w-md">
        {/* Logo */}
        <div className="mb-8 flex justify-center">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-indigo-500 shadow-glow-indigo">
              <span className="text-[16px] font-black text-white">P</span>
            </div>
            <span className="text-[18px] font-black tracking-tight text-white">
              Pulse<span className="gradient-text">Scribe</span>
            </span>
          </Link>
        </div>

        {/* Card */}
        <div className="rounded-2xl border border-white/[0.08] bg-surface p-8 shadow-card">
          {children}
        </div>
      </div>
    </div>
  );
}

/* ── Animated log line ──────────────────────────────────────────────────────── */
function LogLine({ text, color, delay }: { text: string; color: string; delay: number }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setVisible(true), delay);
    return () => clearTimeout(t);
  }, [delay]);
  return (
    <p className={`transition-opacity duration-300 ${visible ? 'opacity-100' : 'opacity-0'} ${color}`}>
      {text}
    </p>
  );
}

/* ── Inline SVG icons ────────────────────────────────────────────────────── */
function GoogleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </svg>
  );
}

function Spinner() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      className="animate-spin"
    >
      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </svg>
  );
}
