import React from 'react';
import { PixelSprite } from './PixelSprite.jsx';

export function AchievementsModal({
  isOpen,
  onClose,
  xp,
  zeroWasteStreak,
  cookedCount,
  savedItemsCount,
  fridgeCount,
}) {
  if (!isOpen) return null;

  const level = Math.floor(xp / 100) + 1;
  const xpProgress = xp % 100;

  const badges = [
    {
      id: 'starter',
      title: 'Zero-Waste Starter',
      req: 'Cook 1 dish',
      unlocked: zeroWasteStreak >= 1 || cookedCount >= 1,
      sprite: 'flame',
    },
    {
      id: 'streak',
      title: 'Rescue Streak x3',
      req: '3-cook streak',
      unlocked: zeroWasteStreak >= 3,
      sprite: 'heart-bolt',
    },
    {
      id: 'level3',
      title: 'PG Master Chef',
      req: 'Reach LVL 3',
      unlocked: level >= 3,
      sprite: 'trophy',
    },
    {
      id: 'pantry',
      title: 'Stocked Shelf',
      req: '10+ fridge items',
      unlocked: fridgeCount >= 10,
      sprite: 'fridge',
    },
    {
      id: 'collector',
      title: 'Cookbook Keeper',
      req: 'Save 2+ recipes',
      unlocked: savedItemsCount >= 2,
      sprite: 'book',
    },
    {
      id: 'level4',
      title: 'Kitchen Legend',
      req: 'Reach LVL 4',
      unlocked: level >= 4,
      sprite: 'star',
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2C241E]/75 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="XP and Achievements"
    >
      <div className="pixel-box relative w-full max-w-lg bg-[#F5E6D3] p-5 dark:bg-[#1E1C19]">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close achievements"
          className="pixel-btn absolute right-3 top-3 bg-[#F9FAFB] px-2.5 py-1.5 text-[#2C241E]"
        >
          <PixelSprite name="close" size={14} />
        </button>

        <div className="flex items-center gap-2.5 pr-8">
          <div className="pixel-box-sm flex h-10 w-10 items-center justify-center bg-[#6BAF5D]">
            <PixelSprite name="trophy" size={22} />
          </div>
          <div>
            <h2 className="font-pixel text-xs text-[#2C241E] dark:text-[#F5E6D3]">
              LVL {level} PROGRESS
            </h2>
            <p className="font-pixel-ui text-xs font-bold text-[#6BAF5D]">
              {xp} TOTAL XP • {xpProgress}/100 NEXT LVL
            </p>
          </div>
        </div>

        {/* XP Bar */}
        <div className="mt-4 h-3.5 w-full overflow-hidden rounded border-2 border-[#2C241E] bg-[#F9FAFB] dark:border-[#463B32] dark:bg-[#181715]">
          <div
            className="h-full bg-[#6BAF5D] transition-all duration-300"
            style={{ width: `${xpProgress}%` }}
          />
        </div>

        {/* Key Stats */}
        <div className="mt-4 grid grid-cols-3 gap-2">
          <div className="pixel-box-sm bg-[#F9FAFB] p-2.5 text-center dark:bg-[#24211E]">
            <div className="font-pixel-ui text-[10px] font-bold text-[#E4574F]">
              ZERO-WASTE
            </div>
            <div className="mt-1 font-pixel text-xs text-[#2C241E] dark:text-[#F5E6D3]">
              {zeroWasteStreak} STREAK
            </div>
          </div>
          <div className="pixel-box-sm bg-[#F9FAFB] p-2.5 text-center dark:bg-[#24211E]">
            <div className="font-pixel-ui text-[10px] font-bold text-[#6BAF5D]">
              CRAFTED
            </div>
            <div className="mt-1 font-pixel text-xs text-[#2C241E] dark:text-[#F5E6D3]">
              {cookedCount} DISHES
            </div>
          </div>
          <div className="pixel-box-sm bg-[#F9FAFB] p-2.5 text-center dark:bg-[#24211E]">
            <div className="font-pixel-ui text-[10px] font-bold text-[#B57A4E]">
              SAVED
            </div>
            <div className="mt-1 font-pixel text-xs text-[#2C241E] dark:text-[#F5E6D3]">
              {savedItemsCount}
            </div>
          </div>
        </div>

        {/* Pixel Badges */}
        <div className="mt-4">
          <div className="mb-2 font-pixel-ui text-[11px] font-bold text-[#B57A4E] dark:text-[#D9A773]">
            ACHIEVEMENTS
          </div>
          <div className="grid grid-cols-2 gap-2">
            {badges.map((b) => (
              <div
                key={b.id}
                className={`pixel-box-sm flex items-center gap-2.5 p-2.5 ${
                  b.unlocked
                    ? 'bg-[#6BAF5D]/20 text-[#2C241E] dark:text-[#F5E6D3]'
                    : 'bg-[#F9FAFB]/70 opacity-60 dark:bg-[#24211E]'
                }`}
              >
                <PixelSprite name={b.sprite} size={22} />
                <div className="min-w-0">
                  <div className="truncate font-pixel-ui text-[11px] font-bold">
                    {b.title}
                  </div>
                  <div className="font-pixel-ui text-[10px] opacity-75">{b.req}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default AchievementsModal;
