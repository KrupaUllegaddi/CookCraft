import React from 'react';
import { PixelSprite } from './PixelSprite.jsx';

const NAV_ITEMS = [
  { id: 'fridge', label: 'FRIDGE', sprite: 'fridge' },
  { id: 'craft', label: 'CRAFT', sprite: 'craft' },
  { id: 'recipes', label: 'RECIPES', sprite: 'book' },
  { id: 'grocery', label: 'LIST', sprite: 'bag' },
];

export function HudHeader({
  activeTab,
  setActiveTab,
  xp,
  zeroWasteStreak,
  groceryCount,
  expiringCount,
  locationGearLabel,
  darkMode,
  onToggleDarkMode,
  sfxMuted,
  onToggleSfxMute,
  onOpenKitchenSetup,
  onOpenAchievements,
  account,
  onOpenAccount,
  onOpenChef,
}) {
  const level = Math.floor(xp / 100) + 1;
  const xpProgress = xp % 100;

  return (
    <>
      <header className="sticky top-0 z-40 border-b-2 border-[#2C241E] bg-[#F9FAFB]/95 backdrop-blur-sm dark:border-[#463B32] dark:bg-[#22201D]/95">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2.5 px-3 py-2 sm:px-6">
          {/* Left: Brand + Clickable RPG Level & XP Badge */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setActiveTab('fridge')}
              className="flex items-center gap-2 text-left transition-transform active:translate-y-0.5 cursor-pointer"
            >
              <div className="pixel-box-sm flex h-9 w-9 items-center justify-center bg-[#6BAF5D]">
                <PixelSprite name="fridge" size={24} title="CookCraft" />
              </div>
              <span className="font-pixel text-xs sm:text-sm text-[#2C241E] dark:text-[#F5E6D3]">
                CookCraft
              </span>
            </button>

            {/* Clickable Level Badge + XP Bar -> Opens XP & Achievements Modal */}
            <button
              type="button"
              onClick={onOpenAchievements}
              title="Open XP & Achievements"
              className="pixel-box-sm flex items-center gap-2 bg-[#F5E6D3] px-2.5 py-1 text-left transition-transform hover:-translate-y-0.5 cursor-pointer dark:bg-[#2C2924]"
            >
              <span className="pixel-box-sm inline-flex items-center gap-1 bg-[#6BAF5D] px-2 py-0.5 font-pixel text-[10px] text-[#F9FAFB]">
                <PixelSprite name="trophy" size={12} />
                LVL {level}
              </span>
              <div className="w-20 sm:w-28">
                <div className="mb-0.5 flex items-center justify-between font-pixel-ui text-[10px] font-bold text-[#2C241E] dark:text-[#F5E6D3]">
                  <span>{xpProgress}/100 XP</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded border border-[#2C241E] bg-[#F9FAFB] dark:border-[#463B32] dark:bg-[#181715]">
                  <div
                    className="h-full bg-[#6BAF5D] transition-all duration-300"
                    style={{ width: `${xpProgress}%` }}
                  />
                </div>
              </div>
              {zeroWasteStreak > 0 ? (
                <span
                  title={`Zero-waste cook streak: ${zeroWasteStreak} ${
                    zeroWasteStreak === 1 ? 'dish' : 'dishes'
                  }`}
                  aria-label={`Zero-waste cook streak: ${zeroWasteStreak}`}
                  className="inline-flex items-center gap-1 rounded border border-[#2C241E] bg-[#FFF3D6] px-1.5 py-0.5 font-pixel-ui text-[9px] font-bold text-[#B5432A] dark:border-[#463B32] dark:bg-[#3A231D] dark:text-[#FF9E8A]"
                >
                  <PixelSprite name="flame" size={11} />
                  <span>STREAK {zeroWasteStreak}</span>
                </span>
              ) : null}
            </button>
          </div>

          {/* Center: 4 Main Navigation Tabs (FRIDGE, CRAFT, RECIPES, LIST) */}
          <nav className="hidden lg:flex items-center gap-1.5" aria-label="Primary Navigation">
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`pixel-btn px-3.5 py-1.5 font-pixel-ui text-xs font-bold ${
                    isActive
                      ? 'bg-[#6BAF5D] text-[#F9FAFB]'
                      : 'bg-[#F5E6D3] text-[#2C241E] hover:bg-[#A7D8FF]/60 dark:bg-[#2E2A25] dark:text-[#F5E6D3]'
                  }`}
                >
                  <PixelSprite name={item.sprite} size={16} />
                  <span>{item.label}</span>
                  {item.id === 'grocery' && groceryCount > 0 ? (
                    <span className="ml-0.5 rounded-full border border-[#2C241E] bg-[#A7D8FF] px-1.5 text-[10px] text-[#2C241E]">
                      {groceryCount}
                    </span>
                  ) : null}
                  {item.id === 'fridge' && expiringCount > 0 ? (
                    <span className="ml-0.5 rounded-full border border-[#2C241E] bg-[#E4574F] px-1.5 text-[10px] text-[#F9FAFB]">
                      {expiringCount}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>

          {/* Right: Compact Location • Gear Pill + Sound + Theme */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenKitchenSetup}
              title={`${locationGearLabel} - Change spot & kitchen gear`}
              aria-label={`Kitchen setup: ${locationGearLabel}`}
              className="pixel-btn bg-[#A7D8FF] px-2.5 py-1.5 font-pixel-ui text-[10px] sm:text-[11px] font-bold text-[#2C241E]"
            >
              <PixelSprite name="pin" size={14} />
              <span className="max-w-[140px] sm:max-w-[220px] truncate">{locationGearLabel}</span>
            </button>

            <button
              type="button"
              data-sfx="custom"
              onClick={onToggleSfxMute}
              aria-label={sfxMuted ? 'Unmute 8-bit sound effects' : 'Mute 8-bit sound effects'}
              className={`pixel-btn px-2 py-1.5 ${
                sfxMuted
                  ? 'bg-[#E4574F]/25 text-[#2C241E] dark:text-[#F5E6D3]'
                  : 'bg-[#A7D8FF] text-[#2C241E]'
              }`}
            >
              <PixelSprite name={sfxMuted ? 'speaker-off' : 'speaker-on'} size={17} />
            </button>

            <button
              type="button"
              onClick={onOpenChef}
              title="Ask the chef"
              aria-label="Ask the chef"
              className="pixel-btn bg-[#F5E6D3] px-2 py-1.5 text-[#2C241E] dark:bg-[#2E2A25] dark:text-[#F5E6D3]"
            >
              <PixelSprite name="whatsapp" size={16} />
              <span className="hidden xl:inline">CHEF</span>
            </button>

            <button
              type="button"
              onClick={onToggleDarkMode}
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              className="pixel-btn bg-[#F5E6D3] px-2 py-1.5 text-[#2C241E] dark:bg-[#2E2A25] dark:text-[#F5E6D3]"
            >
              <PixelSprite name={darkMode ? 'sun' : 'moon'} size={17} />
            </button>

            <button
              type="button"
              onClick={onOpenAccount}
              title={
                account?.status === 'authenticated'
                  ? `Signed in as ${account.displayName || account.email}`
                  : account?.status === 'anonymous'
                    ? 'Cooking as guest — tap to sign in'
                    : 'Sign in or create an account'
              }
              aria-label={
                account?.status === 'authenticated'
                  ? `Account menu for ${account.displayName || account.email}`
                  : account?.status === 'anonymous'
                    ? 'Guest account menu'
                    : 'Sign in'
              }
              className={`pixel-btn px-2 py-1.5 ${
                account?.status === 'authenticated'
                  ? 'bg-[#6BAF5D] text-[#F9FAFB]'
                  : 'bg-[#F5E6D3] text-[#2C241E] dark:bg-[#2E2A25] dark:text-[#F5E6D3]'
              }`}
            >
              {account?.photoURL ? (
                <img
                  src={account.photoURL}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="h-4 w-4 rounded-full border border-[#2C241E] object-cover"
                />
              ) : (
                <PixelSprite
                  name={account?.status === 'authenticated' ? 'check' : 'users'}
                  size={15}
                />
              )}
              <span className="hidden max-w-[90px] truncate sm:inline">
                {account?.status === 'authenticated'
                  ? account.displayName || 'ACCOUNT'
                  : account?.status === 'anonymous'
                    ? 'GUEST'
                    : 'SIGN IN'}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile / Tablet 4-Tab Bottom Navigation Bar */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed bottom-0 left-0 right-0 z-40 border-t-2 border-[#2C241E] bg-[#F9FAFB]/95 px-2 py-1.5 backdrop-blur-sm dark:border-[#463B32] dark:bg-[#22201D]/95 lg:hidden"
        style={{ paddingBottom: 'max(0.375rem, env(safe-area-inset-bottom))' }}
      >
        <div className="mx-auto grid max-w-xl grid-cols-4 gap-1.5">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative flex flex-col items-center justify-center rounded-lg border-2 py-1 font-pixel-ui text-[10px] font-bold transition-colors cursor-pointer ${
                  isActive
                    ? 'border-[#2C241E] bg-[#6BAF5D] text-[#F9FAFB] dark:border-[#0B0A09]'
                    : 'border-transparent text-[#2C241E] hover:bg-[#F5E6D3] dark:text-[#F5E6D3] dark:hover:bg-[#2C2924]'
                }`}
              >
                <PixelSprite name={item.sprite} size={18} />
                <span className="mt-0.5 truncate">{item.label}</span>
                {item.id === 'grocery' && groceryCount > 0 ? (
                  <span className="absolute right-2 top-0.5 rounded-full border border-[#2C241E] bg-[#A7D8FF] px-1 text-[8px] text-[#2C241E]">
                    {groceryCount}
                  </span>
                ) : null}
                {item.id === 'fridge' && expiringCount > 0 ? (
                  <span className="absolute right-2 top-0.5 rounded-full border border-[#2C241E] bg-[#E4574F] px-1 text-[8px] text-[#F9FAFB]">
                    {expiringCount}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}

export default HudHeader;
