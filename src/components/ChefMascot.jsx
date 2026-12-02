import React, { useEffect, useMemo, useState } from 'react';
import { PixelSprite } from './PixelSprite.jsx';
import { sfx } from '../lib/soundFX.js';

export function BlockyChefSvg({ isAlert = true, size = 68 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      shapeRendering="crispEdges"
      className="block select-none"
      role="img"
      aria-label={isAlert ? 'Alert pixel chef mascot' : 'Chill pixel chef mascot'}
    >
      {/* Shadow */}
      <rect x="9" y="30" width="14" height="2" fill="#2C241E" opacity="0.22" />

      {/* Chef Hat Outline */}
      <rect x="10" y="1" width="12" height="1" fill="#2C241E" />
      <rect x="8" y="2" width="2" height="1" fill="#2C241E" />
      <rect x="22" y="2" width="2" height="1" fill="#2C241E" />
      <rect x="7" y="3" width="1" height="4" fill="#2C241E" />
      <rect x="24" y="3" width="1" height="4" fill="#2C241E" />
      <rect x="8" y="7" width="1" height="3" fill="#2C241E" />
      <rect x="23" y="7" width="1" height="3" fill="#2C241E" />

      {/* Chef Hat Poofy White Fill */}
      <rect x="10" y="2" width="12" height="5" fill="#F9FAFB" />
      <rect x="8" y="3" width="16" height="4" fill="#F9FAFB" />
      <rect x="9" y="7" width="14" height="2" fill="#F9FAFB" />
      {/* Hat Pleats & Shading */}
      <rect x="12" y="3" width="1" height="3" fill="#DCE5EC" />
      <rect x="16" y="2" width="1" height="4" fill="#DCE5EC" />
      <rect x="20" y="3" width="2" height="4" fill="#DCE5EC" />
      {/* Hat Sky-Blue Band */}
      <rect x="9" y="8" width="14" height="1" fill="#A7D8FF" />
      <rect x="9" y="9" width="14" height="1" fill="#2C241E" />

      {/* Blocky Head */}
      <rect x="8" y="10" width="1" height="9" fill="#2C241E" />
      <rect x="23" y="10" width="1" height="9" fill="#2C241E" />
      <rect x="9" y="10" width="14" height="9" fill="#F3C29B" />
      {/* Right-side Voxel Face Shading */}
      <rect x="21" y="10" width="2" height="9" fill="#DE9E71" />
      {/* Rosy Cheeks */}
      <rect x="10" y="15" width="2" height="1" fill="#F08A82" />
      <rect x="20" y="15" width="2" height="1" fill="#F08A82" />

      {/* Facial Expression: Alert Wide Eyes vs Chill Smile */}
      {isAlert ? (
        <g>
          {/* Wide White Sclera */}
          <rect x="11" y="12" width="3" height="3" fill="#F9FAFB" />
          <rect x="18" y="12" width="3" height="3" fill="#F9FAFB" />
          {/* Pupils */}
          <rect x="12" y="12" width="2" height="2" fill="#2C241E" />
          <rect x="18" y="12" width="2" height="2" fill="#2C241E" />
          {/* Raised Alert Brows */}
          <rect x="11" y="11" width="3" height="1" fill="#7D4E2D" />
          <rect x="18" y="11" width="3" height="1" fill="#7D4E2D" />
          {/* Surprised Pixel O Mouth */}
          <rect x="15" y="16" width="2" height="2" fill="#2C241E" />
        </g>
      ) : (
        <g>
          {/* Happy Relaxed Curved Eyes */}
          <rect x="11" y="13" width="1" height="1" fill="#2C241E" />
          <rect x="12" y="12" width="1" height="1" fill="#2C241E" />
          <rect x="13" y="13" width="1" height="1" fill="#2C241E" />
          <rect x="18" y="13" width="1" height="1" fill="#2C241E" />
          <rect x="19" y="12" width="1" height="1" fill="#2C241E" />
          <rect x="20" y="13" width="1" height="1" fill="#2C241E" />
          {/* Relaxed Smile */}
          <rect x="13" y="16" width="1" height="1" fill="#2C241E" />
          <rect x="14" y="17" width="4" height="1" fill="#2C241E" />
          <rect x="18" y="16" width="1" height="1" fill="#2C241E" />
        </g>
      )}

      {/* Chin / Neck Collar */}
      <rect x="9" y="19" width="14" height="1" fill="#2C241E" />

      {/* Left Arm */}
      <rect x="6" y="20" width="1" height="5" fill="#2C241E" />
      <rect x="7" y="19" width="2" height="1" fill="#2C241E" />
      <rect x="7" y="20" width="2" height="4" fill="#A7D8FF" />
      <rect x="7" y="24" width="2" height="1" fill="#F3C29B" />
      <rect x="7" y="25" width="2" height="1" fill="#2C241E" />

      {/* Right Arm + Wooden Spoon/Spatula */}
      <rect x="23" y="19" width="2" height="1" fill="#2C241E" />
      <rect x="23" y="20" width="2" height="3" fill="#A7D8FF" />
      <rect x="25" y="20" width="1" height="3" fill="#2C241E" />
      <rect x="23" y="23" width="2" height="2" fill="#F3C29B" />
      <rect x="23" y="25" width="2" height="1" fill="#2C241E" />

      {/* Wooden Spatula / Spoon */}
      <rect x="26" y="11" width="3" height="1" fill="#2C241E" />
      <rect x="25" y="12" width="1" height="5" fill="#2C241E" />
      <rect x="29" y="12" width="1" height="5" fill="#2C241E" />
      <rect x="26" y="12" width="3" height="5" fill="#D9A773" />
      <rect x="27" y="13" width="1" height="3" fill="#B57A4E" />
      <rect x="26" y="17" width="3" height="1" fill="#2C241E" />
      <rect x="26" y="18" width="1" height="8" fill="#2C241E" />
      <rect x="28" y="18" width="1" height="8" fill="#2C241E" />
      <rect x="27" y="18" width="1" height="8" fill="#B57A4E" />
      <rect x="27" y="26" width="1" height="1" fill="#2C241E" />

      {/* White Apron Torso */}
      <rect x="9" y="20" width="1" height="8" fill="#2C241E" />
      <rect x="22" y="20" width="1" height="8" fill="#2C241E" />
      <rect x="10" y="20" width="12" height="8" fill="#F9FAFB" />
      <rect x="20" y="20" width="2" height="8" fill="#DCE5EC" />
      {/* Green Chef Apron Necktie & Pocket */}
      <rect x="12" y="20" width="8" height="1" fill="#6BAF5D" />
      <rect x="15" y="21" width="2" height="1" fill="#6BAF5D" />
      <rect x="13" y="23" width="6" height="4" fill="#6BAF5D" />
      <rect x="14" y="24" width="4" height="2" fill="#9AE087" />

      {/* Bottom Apron Hem & Blocky Boots */}
      <rect x="10" y="28" width="12" height="1" fill="#2C241E" />
      <rect x="10" y="29" width="4" height="2" fill="#2C241E" />
      <rect x="18" y="29" width="4" height="2" fill="#2C241E" />
    </svg>
  );
}

function PixelExclaimBadge() {
  return (
    <svg
      width="26"
      height="28"
      viewBox="0 0 13 14"
      shapeRendering="crispEdges"
      className="pixel-exclaim-bounce block"
      aria-hidden="true"
    >
      {/* Pixel Speech Exclamation Bubble */}
      <rect x="2" y="0" width="9" height="1" fill="#2C241E" />
      <rect x="1" y="1" width="1" height="9" fill="#2C241E" />
      <rect x="11" y="1" width="1" height="9" fill="#2C241E" />
      <rect x="2" y="1" width="9" height="9" fill="#F5C443" />
      <rect x="2" y="10" width="9" height="1" fill="#2C241E" />
      <rect x="5" y="11" width="3" height="1" fill="#F5C443" />
      <rect x="4" y="11" width="1" height="1" fill="#2C241E" />
      <rect x="8" y="11" width="1" height="1" fill="#2C241E" />
      <rect x="6" y="12" width="1" height="2" fill="#2C241E" />
      {/* Bold Red Pixel ! */}
      <rect x="5" y="2" width="3" height="4" fill="#E4574F" />
      <rect x="6" y="2" width="1" height="4" fill="#A62D27" />
      <rect x="5" y="7" width="3" height="2" fill="#E4574F" />
    </svg>
  );
}

export function ChefMascot({
  expiringItems = [],
  onRescueDish,
  onOpenChat,
  visible = true,
}) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [dismissedKey, setDismissedKey] = useState('');
  const [chillExpanded, setChillExpanded] = useState(false);
  const [chillDismissed, setChillDismissed] = useState(false);

  const isAlert = expiringItems.length > 0;
  const expiringSignature = useMemo(
    () => expiringItems.map((i) => `${i.id}:${Math.ceil((i.expiryHours || 24) / 24)}`).join('|'),
    [expiringItems]
  );

  useEffect(() => {
    setActiveIdx(0);
  }, [expiringItems.length]);

  if (!visible) return null;

  // Chill Mode when nothing is expiring soon
  if (!isAlert) {
    if (chillDismissed) return null;
    return (
      <div
        className="fixed bottom-20 right-3 z-40 flex items-end gap-2 lg:bottom-5 lg:right-5"
        role="complementary"
        aria-label="Kitchen mascot companion"
      >
        {chillExpanded ? (
          <div className="pixel-box relative flex items-center gap-2 bg-[#F9FAFB] px-3 py-2 text-[#2C241E] dark:bg-[#24211E] dark:text-[#F5E6D3]">
            <span className="font-pixel-ui text-[11px] font-bold text-[#437A39] dark:text-[#9AE087]">
              ALL FRESH!
            </span>
            <button
              type="button"
              onClick={() => onOpenChat?.()}
              className="pixel-btn bg-[#6BAF5D] px-2 py-0.5 font-pixel text-[8px] text-[#F9FAFB]"
            >
              ASK CHEF
            </button>
            <button
              type="button"
              onClick={() => setChillDismissed(true)}
              aria-label="Hide chef mascot"
              className="rounded border border-[#2C241E] bg-[#F5E6D3] p-0.5 hover:bg-[#E4574F] cursor-pointer"
            >
              <PixelSprite name="close" size={11} />
            </button>
          </div>
        ) : null}

        <button
          type="button"
          data-sfx="custom"
          onClick={() => {
            sfx.mascotChirp(false);
            setChillExpanded((v) => !v);
          }}
          title="Chill Chef (All ingredients fresh)"
          className="pixel-box-sm flex flex-col items-center bg-[#F5E6D3]/95 p-1.5 transition-transform hover:-translate-y-0.5 cursor-pointer dark:bg-[#24211E]"
        >
          <div className="pixel-mascot-idle">
            <BlockyChefSvg isAlert={false} size={44} />
          </div>
        </button>
      </div>
    );
  }

  // Alert Mode: dismissed for current expiring set
  if (dismissedKey === expiringSignature) return null;

  const safeIdx = activeIdx % expiringItems.length;
  const focusedItem = expiringItems[safeIdx];
  const daysLeft = Math.max(1, Math.ceil((Number(focusedItem.expiryHours) || 24) / 24));

  const handleMascotClick = () => {
    sfx.mascotChirp(true);
    if (expiringItems.length > 1) {
      setActiveIdx((i) => (i + 1) % expiringItems.length);
    }
  };

  return (
    <aside
      className="fixed bottom-20 right-3 z-40 flex max-w-[340px] items-end gap-2 sm:max-w-[380px] lg:bottom-5 lg:right-5"
      aria-label="Spoil alert chef companion"
    >
      {/* Compact RPG Speech Bubble */}
      <div className="pixel-box relative bg-[#F9FAFB] p-3 text-[#2C241E] dark:bg-[#24211E] dark:text-[#F5E6D3]">
        <button
          type="button"
          onClick={() => setDismissedKey(expiringSignature)}
          aria-label="Dismiss spoil alert"
          className="absolute right-1.5 top-1.5 rounded border border-[#2C241E] bg-[#F5E6D3] p-0.5 hover:bg-[#E4574F] cursor-pointer dark:bg-[#2E2A25]"
        >
          <PixelSprite name="close" size={11} />
        </button>

        <div className="flex items-start gap-2 pr-5">
          <div className="pixel-slot shrink-0 bg-[#F5E6D3] p-1 dark:bg-[#1B1917]">
            <PixelSprite name={focusedItem.sprite} size={22} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-pixel text-[9px] text-[#E4574F]">SPOIL ALERT!</span>
              {expiringItems.length > 1 ? (
                <span className="rounded border border-[#2C241E] bg-[#F5E6D3] px-1 font-pixel-ui text-[9px] font-bold text-[#2C241E]">
                  {safeIdx + 1}/{expiringItems.length}
                </span>
              ) : null}
            </div>
            <p className="mt-0.5 font-pixel-ui text-xs font-bold leading-snug text-[#2C241E] dark:text-[#F5E6D3]">
              {focusedItem.name} expires in {daysLeft}d!
            </p>
          </div>
        </div>

        <div className="mt-2.5 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onRescueDish(focusedItem)}
            className="pixel-btn w-full bg-[#6BAF5D] px-3 py-1.5 font-pixel text-[9px] text-[#F9FAFB]"
          >
            <PixelSprite name="flame" size={13} />
            <span>RESCUE DISH</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => onOpenChat?.()}
          className="mt-1.5 flex w-full items-center justify-center gap-1 rounded border-2 border-dashed border-[#2C241E]/40 px-3 py-1 font-pixel-ui text-[9px] font-bold text-[#8A6A4A] hover:bg-[#F5E6D3] dark:border-[#F5E6D3]/30 dark:text-[#B9A48C] dark:hover:bg-[#2E2A25]"
        >
          <PixelSprite name="whatsapp" size={11} />
          <span>ASK THE CHEF</span>
        </button>
      </div>

      {/* Blocky Voxel Chef Character + Bouncing ! Bubble */}
      <button
        type="button"
        data-sfx="custom"
        onClick={handleMascotClick}
        title={
          expiringItems.length > 1
            ? 'Tap Chef to cycle expiring items'
            : 'Tap Chef!'
        }
        className="relative flex shrink-0 flex-col items-center cursor-pointer focus:outline-none"
      >
        <div className="mb-0.5">
          <PixelExclaimBadge />
        </div>
        <div className="pixel-mascot-bob">
          <BlockyChefSvg isAlert={true} size={64} />
        </div>
      </button>
    </aside>
  );
}

export default ChefMascot;
