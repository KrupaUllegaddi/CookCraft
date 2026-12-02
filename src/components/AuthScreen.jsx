import React, { useEffect, useRef, useState } from 'react';
import { PixelSprite } from './PixelSprite.jsx';
import {
  sendPasswordReset,
  signInWithEmail,
  signInWithGoogle,
  signUpWithEmail,
} from '../lib/firebase.js';

function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" width="16" height="16" aria-hidden="true" focusable="false">
      <path
        fill="#FFC107"
        d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.6-.4-3.9z"
      />
      <path
        fill="#FF3D00"
        d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
      />
      <path
        fill="#4CAF50"
        d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.3 0-9.7-3.3-11.3-8l-6.6 5.1C9.5 39.6 16.2 44 24 44z"
      />
      <path
        fill="#1976D2"
        d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.1-4.1 5.6l6.2 5.2C41.1 35.4 44 30.1 44 24c0-1.3-.1-2.6-.4-3.9z"
      />
    </svg>
  );
}

const inputClass =
  'w-full rounded-lg border-2 border-[#2C241E] bg-[#FFFDF7] px-3 py-2.5 text-sm text-[#2C241E] placeholder-[#8A7A66] outline-none focus:border-[#6BAF5D] focus:ring-2 focus:ring-[#6BAF5D]/40 dark:border-[#463B32] dark:bg-[#1B1917] dark:text-[#F5E6D3] dark:placeholder-[#8C8073]';

const labelClass =
  'mb-1 block font-pixel-ui text-[10px] font-bold tracking-wide text-[#8A6A4A] dark:text-[#D9A773]';

export function AuthScreen({
  isConfigured = true,
  closable = false,
  onClose,
  onGuest,
  onSuccess,
  initialEmail = '',
}) {
  const [mode, setMode] = useState('login'); // login | signup
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const emailRef = useRef(null);

  useEffect(() => {
    const t = setTimeout(() => emailRef.current?.focus(), 120);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!closable) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape' && !busy) onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [closable, busy, onClose]);

  const resetMessages = () => {
    setError('');
    setNotice('');
  };

  const switchMode = (next) => {
    if (busy) return;
    setMode(next);
    resetMessages();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (busy) return;
    resetMessages();

    if (!isConfigured) {
      setError('Cloud accounts are not configured on this build. Continue as a guest instead.');
      return;
    }
    if (!email.trim() || !password) {
      setError('Enter your email and password.');
      return;
    }
    if (mode === 'signup' && password.length < 6) {
      setError('Use at least 6 characters for your password.');
      return;
    }

    setBusy('email');
    try {
      const res =
        mode === 'signup'
          ? await signUpWithEmail({ email, password, displayName })
          : await signInWithEmail({ email, password });

      if (!res.ok) {
        setError(res.message || 'Could not sign in. Please try again.');
        return;
      }
      setNotice(mode === 'signup' ? 'Account created. Welcome!' : 'Signed in.');
      onSuccess?.(res.user);
    } finally {
      setBusy('');
    }
  };

  const handleGoogle = async () => {
    if (busy) return;
    resetMessages();
    if (!isConfigured) {
      setError('Cloud accounts are not configured on this build. Continue as a guest instead.');
      return;
    }
    setBusy('google');
    try {
      const res = await signInWithGoogle();
      if (!res.ok) {
        setError(res.message || 'Google sign-in failed.');
        return;
      }
      if (res.redirect) {
        setNotice('Opening Google sign-in…');
        return;
      }
      onSuccess?.(res.user);
    } finally {
      setBusy('');
    }
  };

  const handleForgot = async () => {
    if (busy) return;
    resetMessages();
    if (!isConfigured) {
      setError('Cloud accounts are not configured on this build.');
      return;
    }
    if (!email.trim()) {
      setError('Type your email above, then tap "Forgot password".');
      emailRef.current?.focus();
      return;
    }
    setBusy('reset');
    try {
      const res = await sendPasswordReset(email);
      if (!res.ok) {
        setError(res.message || 'Could not send the reset email.');
        return;
      }
      setNotice(`Reset link sent to ${email.trim()}. Check your inbox.`);
    } finally {
      setBusy('');
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center overflow-y-auto bg-[#F5E6D3] px-4 py-8 pixel-bg-grid dark:bg-[#181715] sm:items-center">
      <div className="w-full max-w-md">
        {closable ? (
          <div className="mb-3 flex justify-end">
            <button
              type="button"
              onClick={() => !busy && onClose?.()}
              aria-label="Close sign in"
              className="pixel-btn bg-[#F9FAFB] px-2.5 py-1.5 text-[#2C241E] dark:bg-[#2E2A25] dark:text-[#F5E6D3]"
            >
              <PixelSprite name="close" size={16} />
            </button>
          </div>
        ) : null}

        <section className="pixel-box bg-[#F9FAFB] p-5 dark:bg-[#24211E] sm:p-6">
          <header className="mb-5 flex items-center gap-3">
            <div className="pixel-box-sm flex h-11 w-11 shrink-0 items-center justify-center bg-[#6BAF5D]">
              <PixelSprite name="fridge" size={26} title="CookCraft" />
            </div>
            <div className="min-w-0">
              <h1 className="font-pixel text-sm text-[#2C241E] dark:text-[#F5E6D3]">
                {mode === 'signup' ? 'JOIN COOKCRAFT' : 'WELCOME BACK'}
              </h1>
              <p className="mt-1 font-pixel-ui text-[11px] font-bold text-[#8A6A4A] dark:text-[#D9A773]">
                Your fridge, recipes and streaks — on every device.
              </p>
            </div>
          </header>

          {!isConfigured ? (
            <div
              role="note"
              className="mb-4 rounded-lg border-2 border-[#E4574F] bg-[#E4574F]/10 px-3 py-2 font-pixel-ui text-[11px] font-bold text-[#8C2E27] dark:text-[#FF9E8A]"
            >
              Cloud login is not configured. Add your Firebase keys to .env to enable accounts, or
              continue as a guest.
            </div>
          ) : null}

          {/* Mode switch */}
          <div className="mb-4 grid grid-cols-2 gap-1.5" role="tablist" aria-label="Sign in or sign up">
            {[
              { id: 'login', label: 'LOG IN' },
              { id: 'signup', label: 'SIGN UP' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={mode === tab.id}
                onClick={() => switchMode(tab.id)}
                className={`pixel-btn justify-center px-3 py-2 font-pixel-ui text-[11px] font-bold ${
                  mode === tab.id
                    ? 'bg-[#2C241E] text-[#F9FAFB]'
                    : 'bg-[#F5E6D3] text-[#2C241E] dark:bg-[#2E2A25] dark:text-[#F5E6D3]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} noValidate>
            {mode === 'signup' ? (
              <div className="mb-3">
                <label className="block">
                  <span className={labelClass}>DISPLAY NAME</span>
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Chef Ana"
                    autoComplete="nickname"
                    maxLength={32}
                    className={inputClass}
                  />
                </label>
              </div>
            ) : null}

            <div className="mb-3">
              <label className="block">
                <span className={labelClass}>EMAIL</span>
                <input
                  ref={emailRef}
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  inputMode="email"
                  className={inputClass}
                />
              </label>
            </div>

            <div className="mb-2">
              <label className="block">
                <span className={labelClass}>PASSWORD</span>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'signup' ? 'At least 6 characters' : 'Your password'}
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                    className={`${inputClass} pr-14`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded px-2 py-1 font-pixel-ui text-[10px] font-bold text-[#8A6A4A] hover:text-[#2C241E] dark:text-[#D9A773] dark:hover:text-[#F5E6D3]"
                  >
                    {showPassword ? 'HIDE' : 'SHOW'}
                  </button>
                </div>
              </label>
            </div>

            {mode === 'login' ? (
              <div className="mb-3 flex justify-end">
                <button
                  type="button"
                  onClick={handleForgot}
                  disabled={busy === 'reset'}
                  className="font-pixel-ui text-[10px] font-bold text-[#437A39] underline-offset-2 hover:underline disabled:opacity-60 dark:text-[#9AE087]"
                >
                  {busy === 'reset' ? 'SENDING…' : 'Forgot password?'}
                </button>
              </div>
            ) : (
              <p className="mb-3 font-pixel-ui text-[10px] font-bold leading-relaxed text-[#8A6A4A] dark:text-[#B9A48C]">
                By signing up you agree to keep your kitchen weird.
              </p>
            )}

            {error ? (
              <div
                role="alert"
                aria-live="assertive"
                className="mb-3 rounded-lg border-2 border-[#E4574F] bg-[#E4574F]/10 px-3 py-2 font-pixel-ui text-[11px] font-bold text-[#8C2E27] dark:text-[#FF9E8A]"
              >
                {error}
              </div>
            ) : null}

            {notice ? (
              <div
                role="status"
                aria-live="polite"
                className="mb-3 rounded-lg border-2 border-[#6BAF5D] bg-[#6BAF5D]/12 px-3 py-2 font-pixel-ui text-[11px] font-bold text-[#2F5A28] dark:text-[#9AE087]"
              >
                {notice}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={Boolean(busy)}
              className="pixel-btn w-full justify-center bg-[#6BAF5D] px-4 py-3 font-pixel-ui text-xs font-bold text-[#F9FAFB] disabled:opacity-70"
            >
              <PixelSprite name={busy === 'email' ? 'clock' : 'check'} size={15} />
              <span>
                {busy === 'email'
                  ? 'PLEASE WAIT…'
                  : mode === 'signup'
                    ? 'CREATE ACCOUNT'
                    : 'LOG IN'}
              </span>
            </button>
          </form>

          <div className="my-4 flex items-center gap-2" aria-hidden="true">
            <span className="h-0.5 flex-1 bg-[#2C241E]/15 dark:bg-[#F5E6D3]/15" />
            <span className="font-pixel-ui text-[10px] font-bold text-[#8A6A4A] dark:text-[#B9A48C]">
              OR
            </span>
            <span className="h-0.5 flex-1 bg-[#2C241E]/15 dark:bg-[#F5E6D3]/15" />
          </div>

          <button
            type="button"
            onClick={handleGoogle}
            disabled={Boolean(busy)}
            className="pixel-btn w-full justify-center bg-[#FFFDF7] px-4 py-3 font-pixel-ui text-xs font-bold text-[#2C241E] disabled:opacity-70 dark:bg-[#2E2A25] dark:text-[#F5E6D3]"
          >
            <GoogleMark />
            <span>{busy === 'google' ? 'CONNECTING…' : 'CONTINUE WITH GOOGLE'}</span>
          </button>

          <div className="mt-4 border-t-2 border-dashed border-[#2C241E]/15 pt-3 dark:border-[#F5E6D3]/15">
            <button
              type="button"
              onClick={() => onGuest?.()}
              disabled={Boolean(busy)}
              className="w-full rounded-lg px-3 py-2 font-pixel-ui text-[11px] font-bold text-[#8A6A4A] hover:bg-[#F5E6D3] hover:text-[#2C241E] disabled:opacity-60 dark:text-[#B9A48C] dark:hover:bg-[#2E2A25] dark:hover:text-[#F5E6D3]"
            >
              Continue as guest — saved on this device only
            </button>
          </div>
        </section>

        <p className="mt-3 text-center font-pixel-ui text-[10px] font-bold text-[#8A6A4A] dark:text-[#8A7A66]">
          Guest mode keeps everything in localStorage. Sign in to sync your room.
        </p>
      </div>
    </div>
  );
}

export default AuthScreen;
