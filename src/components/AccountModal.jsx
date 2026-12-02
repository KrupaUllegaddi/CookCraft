import React, { useEffect } from 'react';
import { PixelSprite } from './PixelSprite.jsx';

function initialOf(name = '', email = '') {
  const source = String(name || email || '?').trim();
  return source ? source[0].toUpperCase() : '?';
}

export function AccountModal({ isOpen, onClose, user, onSignOut, onCreateAccount }) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isGuest = !user || user.isAnonymous;
  const name = user?.displayName || (isGuest ? 'Guest cook' : 'CookCraft chef');
  const email = user?.email || '';
  const provider = isGuest ? 'GUEST' : user?.providerData?.[0]?.providerId === 'google.com' ? 'GOOGLE' : 'EMAIL';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-3 sm:items-center"
      onClick={() => onClose?.()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Account"
        onClick={(e) => e.stopPropagation()}
        className="pixel-box w-full max-w-sm bg-[#F9FAFB] p-5 dark:bg-[#24211E]"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-pixel text-xs text-[#2C241E] dark:text-[#F5E6D3]">ACCOUNT</h2>
          <button
            type="button"
            onClick={() => onClose?.()}
            aria-label="Close account panel"
            className="pixel-btn bg-[#F5E6D3] px-2 py-1 text-[#2C241E] dark:bg-[#2E2A25] dark:text-[#F5E6D3]"
          >
            <PixelSprite name="close" size={14} />
          </button>
        </div>

        <div className="mb-4 flex items-center gap-3">
          {user?.photoURL ? (
            <img
              src={user.photoURL}
              alt=""
              referrerPolicy="no-referrer"
              className="h-12 w-12 rounded-full border-2 border-[#2C241E] object-cover dark:border-[#463B32]"
            />
          ) : (
            <div className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#2C241E] bg-[#6BAF5D] font-pixel text-base text-[#F9FAFB] dark:border-[#463B32]">
              {initialOf(name, email)}
            </div>
          )}
          <div className="min-w-0">
            <p className="truncate font-pixel-ui text-sm font-bold text-[#2C241E] dark:text-[#F5E6D3]">
              {name}
            </p>
            <p className="truncate font-pixel-ui text-[11px] font-bold text-[#8A6A4A] dark:text-[#B9A48C]">
              {isGuest ? 'Not signed in' : email}
            </p>
            <span className="mt-1 inline-block rounded border border-[#2C241E] bg-[#F5E6D3] px-1.5 py-0.5 font-pixel-ui text-[9px] font-bold text-[#2C241E] dark:border-[#463B32] dark:bg-[#2E2A25] dark:text-[#F5E6D3]">
              {provider}
            </span>
          </div>
        </div>

        {isGuest ? (
          <>
            <p className="mb-3 font-pixel-ui text-[11px] font-bold leading-relaxed text-[#8A6A4A] dark:text-[#B9A48C]">
              You are cooking as a guest. Your fridge and streak live only on this device — sign in
              to sync them across phones.
            </p>
            <button
              type="button"
              onClick={() => onCreateAccount?.()}
              className="pixel-btn w-full justify-center bg-[#6BAF5D] px-4 py-2.5 font-pixel-ui text-xs font-bold text-[#F9FAFB]"
            >
              <PixelSprite name="star" size={14} />
              <span>CREATE AN ACCOUNT</span>
            </button>
          </>
        ) : (
          <>
            <div className="mb-3 rounded-lg border-2 border-[#6BAF5D]/40 bg-[#6BAF5D]/10 px-3 py-2 font-pixel-ui text-[10px] font-bold leading-relaxed text-[#2F5A28] dark:text-[#9AE087]">
              Signed in. Your room, fridge and saved recipes sync automatically.
            </div>
            <button
              type="button"
              onClick={() => onSignOut?.()}
              className="pixel-btn w-full justify-center bg-[#E4574F] px-4 py-2.5 font-pixel-ui text-xs font-bold text-[#F9FAFB]"
            >
              <PixelSprite name="arrow-left" size={14} />
              <span>SIGN OUT</span>
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export default AccountModal;
