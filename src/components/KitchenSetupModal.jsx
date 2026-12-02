import React from 'react';
import { PixelSprite } from './PixelSprite.jsx';
import { EQUIPMENT_OPTIONS, LOCATIONS } from '../data/catalog.js';

export function KitchenSetupModal({
  isOpen,
  onClose,
  locationId,
  onSelectLocation,
  selectedGear,
  onToggleGear,
  matchedCount,
}) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2C241E]/75 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Kitchen Spot and Gear"
    >
      <div className="pixel-box relative w-full max-w-lg bg-[#F5E6D3] p-5 dark:bg-[#1E1C19]">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close kitchen setup"
          className="pixel-btn absolute right-3 top-3 bg-[#F9FAFB] px-2.5 py-1.5 text-[#2C241E]"
        >
          <PixelSprite name="close" size={14} />
        </button>

        <div className="flex items-center gap-2 pr-8">
          <PixelSprite name="pin" size={20} />
          <h2 className="font-pixel text-xs text-[#2C241E] dark:text-[#F5E6D3]">
            KITCHEN SETUP
          </h2>
        </div>

        <p className="mt-1 text-xs text-[#2C241E]/75 dark:text-[#F5E6D3]/75">
          Pick your spot &amp; gear to filter recipes ({matchedCount} matched).
        </p>

        {/* Spot Pills */}
        <div className="mt-4">
          <div className="mb-2 font-pixel-ui text-[11px] font-bold text-[#B57A4E] dark:text-[#D9A773]">
            SPOT
          </div>
          <div className="grid grid-cols-2 gap-2">
            {LOCATIONS.map((loc) => {
              const active = locationId === loc.id;
              return (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() => onSelectLocation(loc.id)}
                  className={`pixel-btn px-3 py-2 font-pixel-ui text-xs font-bold ${
                    active
                      ? 'bg-[#6BAF5D] text-[#F9FAFB]'
                      : 'bg-[#F9FAFB] text-[#2C241E] dark:bg-[#2E2A25] dark:text-[#F5E6D3]'
                  }`}
                >
                  <PixelSprite name={active ? 'check' : 'pin'} size={14} />
                  <span>{loc.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Gear Toggles */}
        <div className="mt-4">
          <div className="mb-2 font-pixel-ui text-[11px] font-bold text-[#B57A4E] dark:text-[#D9A773]">
            GEAR
          </div>
          <div className="flex flex-wrap gap-2">
            {EQUIPMENT_OPTIONS.map((eq) => {
              const selected = selectedGear.includes(eq.id);
              return (
                <button
                  key={eq.id}
                  type="button"
                  onClick={() => onToggleGear(eq.id)}
                  className={`pixel-btn px-3 py-2 font-pixel-ui text-xs font-bold ${
                    selected
                      ? 'bg-[#B57A4E] text-[#F9FAFB]'
                      : 'bg-[#F9FAFB] text-[#2C241E] dark:bg-[#2E2A25] dark:text-[#F5E6D3]'
                  }`}
                >
                  <PixelSprite name={eq.sprite} size={16} />
                  <span>{eq.label}</span>
                  {selected ? <PixelSprite name="check" size={13} /> : null}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="pixel-btn bg-[#6BAF5D] px-5 py-2 font-pixel text-[10px] text-[#F9FAFB]"
          >
            DONE
          </button>
        </div>
      </div>
    </div>
  );
}

export default KitchenSetupModal;
