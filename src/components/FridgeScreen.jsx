import React, { useEffect, useState } from 'react';
import { PixelSprite } from './PixelSprite.jsx';
import {
  CATEGORIES,
  INGREDIENT_CATALOG,
  QUICK_ADD_PRESETS,
  resolveIngredientMeta,
} from '../data/catalog.js';
import { formatExpiryBadge } from '../utils/matching.js';
import { sfx } from '../lib/soundFX.js';

const EXPIRY_CHIPS = [
  { days: 1, label: '1D' },
  { days: 3, label: '3D' },
  { days: 7, label: '7D' },
];

function getActiveExpiryChip(expiryHours) {
  const days = Math.max(1, Math.ceil((Number(expiryHours) || 24) / 24));
  if (days <= 2) return 1;
  if (days <= 5) return 3;
  return 7;
}

export function FridgeScreen({
  allFridgeItems,
  currentUid,
  displayName,
  onChangeDisplayName,
  roomMembers,
  roomCode,
  onChangeRoomCode,
  onGenerateRoomCode,
  syncStatus,
  onStepQuantity,
  onRemoveItem,
  onTogglePin,
  onToggleShared,
  onSetExpiryDays,
  onAddIngredient,
  onQuickAdd,
  onOpenScanner,
  expiringItems = [],
  onOpenRescueRecipes,
  roomNotice = '',
  onDismissRoomNotice,
}) {
  const [fridgeOpen, setFridgeOpen] = useState(true);
  const [codeDraft, setCodeDraft] = useState(roomCode || '');
  const [shelfFilter, setShelfFilter] = useState('all'); // 'all' | 'mine' | uid
  const [nameInput, setNameInput] = useState('');
  const [categoryInput, setCategoryInput] = useState(CATEGORIES[0]);
  const [qtyInput, setQtyInput] = useState('2');
  const [unitInput, setUnitInput] = useState('pcs');
  const [expiryDaysInput, setExpiryDaysInput] = useState(3);
  const [sharedInput, setSharedInput] = useState(false);
  const [selectedPresetKey, setSelectedPresetKey] = useState('custom');

  useEffect(() => {
    setCodeDraft(roomCode || '');
  }, [roomCode]);

  const toggleFridgeDoor = () => {
    setFridgeOpen((v) => {
      const next = !v;
      sfx.fridgeDoor(next);
      return next;
    });
  };

  const handleCodeSubmit = (e) => {
    e.preventDefault();
    onChangeRoomCode(codeDraft);
  };

  const memberEntries = Object.entries(roomMembers || {});
  const visibleItems = allFridgeItems.filter((item) => {
    if (shelfFilter === 'mine') return item.ownerId === currentUid;
    if (shelfFilter !== 'all') return item.ownerId === shelfFilter;
    return true;
  });

  const hotbarItems = allFridgeItems.filter((item) => item.pinned).slice(0, 9);
  const shelfPreview = visibleItems.filter((item) => Number(item.qty) > 0).slice(0, 8);

  const handleSelectCatalogPreset = (key) => {
    setSelectedPresetKey(key);
    if (key === 'custom') return;
    const meta = INGREDIENT_CATALOG[key];
    if (meta) {
      setNameInput(meta.name);
      setCategoryInput(meta.category);
      setUnitInput(meta.unit);
      setExpiryDaysInput(getActiveExpiryChip(meta.expiryHours));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = nameInput.trim();
    if (!trimmed) return;
    const meta = resolveIngredientMeta(trimmed);
    onAddIngredient({
      key: meta.key,
      name: trimmed,
      qty: Math.max(0.5, Number(qtyInput) || 1),
      unit: unitInput.trim() || meta.unit || 'pcs',
      category: categoryInput,
      sprite: meta.sprite,
      expiryHours: expiryDaysInput * 24,
      shared: sharedInput,
    });
    setNameInput('');
    setSelectedPresetKey('custom');
  };

  return (
    <div className="space-y-5">
      {/* Top Row: Mini Pixel Fridge + Real Room Sync / Quick Add */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className="pixel-box relative overflow-hidden bg-[#F9FAFB] p-4 dark:bg-[#24211E] lg:col-span-5">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <PixelSprite name="fridge" size={18} />
              <h1 className="font-pixel text-[11px] text-[#2C241E] dark:text-[#F5E6D3]">
                MINI FRIDGE
              </h1>
            </div>
            <button
              type="button"
              data-sfx="custom"
              onClick={toggleFridgeDoor}
              aria-expanded={fridgeOpen}
              aria-label={fridgeOpen ? 'Close mini fridge door' : 'Open mini fridge door'}
              title={fridgeOpen ? 'Close mini fridge door' : 'Open mini fridge door'}
              className="pixel-btn bg-[#A7D8FF] px-3 py-1 font-pixel-ui text-[11px] font-bold text-[#2C241E]"
            >
              {fridgeOpen ? 'CLOSE DOOR' : 'OPEN DOOR'}
            </button>
          </div>

          <div className="fridge-perspective relative mx-auto max-w-sm">
            <div className="pixel-box relative min-h-[225px] overflow-hidden bg-gradient-to-b from-[#DCEEFF] via-[#EAF5FF] to-[#D4ECFF] p-3 dark:from-[#1B2B38] dark:via-[#1F3140] dark:to-[#182632]">
              <div className="pixel-scan-beam" aria-hidden="true" />

              <div className="pixel-box-sm relative z-10 mb-2.5 flex items-center justify-between bg-[#2C241E] px-2.5 py-1.5 text-[#6BAF5D]">
                <span className="font-pixel text-[10px] text-[#9AE087]">
                  SCAN INGREDIENTS!
                </span>
                <span className="inline-block h-2 w-2 rounded-sm bg-[#6BAF5D] shadow-[0_0_8px_#6BAF5D]" />
              </div>

              <div className="relative z-10 mb-2.5 grid grid-cols-4 gap-1.5 rounded-lg border-2 border-[#2C241E] bg-[#F9FAFB]/85 p-1.5 dark:border-[#463B32] dark:bg-[#15202B]/90">
                {shelfPreview.length > 0 ? (
                  shelfPreview.map((item) => {
                    const badge = formatExpiryBadge(item.expiryHours);
                    return (
                      <div
                        key={item.id}
                        className="pixel-slot relative flex flex-col items-center justify-center bg-[#F5E6D3] p-1 text-center dark:bg-[#282520]"
                        title={`${item.name} (${item.qty} ${item.unit})`}
                      >
                        {badge.urgent ? (
                          <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-[#E4574F]" />
                        ) : null}
                        <PixelSprite name={item.sprite} size={22} />
                        <span className="mt-0.5 w-full truncate font-pixel-ui text-[9px] font-bold text-[#2C241E] dark:text-[#F5E6D3]">
                          {item.name}
                        </span>
                      </div>
                    );
                  })
                ) : (
                  <div className="col-span-4 py-4 text-center font-pixel-ui text-[11px] font-bold text-[#2C241E]/75 dark:text-[#F5E6D3]/75">
                    Empty fridge — scan or quick-add below!
                  </div>
                )}
              </div>

              <button
                type="button"
                data-sfx="custom"
                onClick={onOpenScanner}
                className="pixel-btn relative z-10 w-full bg-[#6BAF5D] px-4 py-2 font-pixel text-[10px] text-[#F9FAFB]"
              >
                <PixelSprite name="camera" size={16} />
                <span>SCAN INGREDIENTS</span>
              </button>

              <div
                onClick={toggleFridgeDoor}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    toggleFridgeDoor();
                  }
                }}
                aria-label={fridgeOpen ? 'Close fridge door' : 'Open fridge door'}
                className={`fridge-door absolute inset-0 z-30 flex cursor-pointer flex-col justify-between rounded-[8px] border-2 border-[#2C241E] bg-gradient-to-br from-[#F9FAFB] via-[#EFF4F8] to-[#DCE6F0] p-4 shadow-lg dark:border-[#463B32] dark:from-[#383530] dark:via-[#2E2B27] dark:to-[#24211E] ${
                  fridgeOpen ? 'fridge-door-open pointer-events-none opacity-90' : ''
                }`}
              >
                <div className="flex items-start justify-between border-b-2 border-[#2C241E] pb-2 dark:border-[#463B32]">
                  <span className="font-pixel text-[10px] text-[#2C241E] dark:text-[#F5E6D3]">
                    COOKCRAFT
                  </span>
                  <div className="h-9 w-2.5 rounded border-2 border-[#2C241E] bg-[#B57A4E]" />
                </div>
                <div className="my-auto flex items-center justify-between">
                  <div className="pixel-box-sm inline-flex items-center gap-2 bg-[#F5E6D3] px-3 py-1.5 dark:bg-[#1E1C19]">
                    <PixelSprite name="heart-bolt" size={18} />
                    <span className="font-pixel-ui text-xs font-bold">OPEN FRIDGE</span>
                  </div>
                  <div className="h-16 w-3 rounded border-2 border-[#2C241E] bg-[#B57A4E]" />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Right: Room Invite Code Sync + Real Members + Quick Add */}
        <section className="pixel-box flex flex-col justify-between bg-[#F9FAFB] p-4 dark:bg-[#24211E] lg:col-span-7">
          <div className="space-y-3.5">
            {/* Shared Room Invite Code */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#2C241E]/15 pb-3 dark:border-[#F5E6D3]/15">
              <div className="flex flex-wrap items-center gap-2">
                <PixelSprite name="users" size={18} />
                <span className="font-pixel text-[10px] text-[#2C241E] dark:text-[#F5E6D3]">
                  ROOM SYNC
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded border border-[#2C241E] px-2 py-0.5 font-pixel-ui text-[10px] font-bold ${
                    syncStatus?.connected
                      ? 'bg-[#6BAF5D] text-[#F9FAFB]'
                      : 'bg-[#F5E6D3] text-[#2C241E] dark:bg-[#2E2A25] dark:text-[#F5E6D3]'
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      syncStatus?.connected ? 'bg-[#F9FAFB] animate-pulse' : 'bg-[#B57A4E]'
                    }`}
                  />
                  {syncStatus?.label || 'OFFLINE CACHE'}
                </span>
              </div>

              <form onSubmit={handleCodeSubmit} className="flex flex-wrap items-center gap-1.5">
                <input
                  id="fridge-code-input"
                  type="text"
                  maxLength={17}
                  value={codeDraft}
                  onChange={(e) =>
                    setCodeDraft(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 17))
                  }
                  placeholder="ROOM-XXXXXXXX"
                  aria-label="Room invite code"
                  className="w-36 rounded-lg border-2 border-[#2C241E] bg-[#F5E6D3] px-2 py-1 text-center font-pixel text-[10px] uppercase tracking-wider text-[#2C241E] dark:border-[#463B32] dark:bg-[#181715] dark:text-[#F5E6D3]"
                />
                <button
                  type="submit"
                  className="pixel-btn bg-[#6BAF5D] px-2.5 py-1 font-pixel-ui text-[11px] font-bold text-[#F9FAFB]"
                >
                  JOIN
                </button>
                <button
                  type="button"
                  onClick={onGenerateRoomCode}
                  title="Generate new room code"
                  className="pixel-btn bg-[#A7D8FF] px-2.5 py-1 font-pixel-ui text-[11px] font-bold text-[#2C241E]"
                >
                  NEW
                </button>
              </form>
            </div>

            {roomNotice ? (
              <div
                role="status"
                className="flex items-center justify-between gap-2 rounded-lg border-2 border-[#2C241E] bg-[#A7D8FF]/45 px-2.5 py-1.5 font-pixel-ui text-[11px] font-bold text-[#2C241E] dark:border-[#463B32] dark:text-[#F5E6D3]"
              >
                <span>{roomNotice}</span>
                {onDismissRoomNotice ? (
                  <button
                    type="button"
                    onClick={onDismissRoomNotice}
                    aria-label="Dismiss room notice"
                    className="rounded border border-[#2C241E] bg-[#F9FAFB] px-1.5 py-0.5 text-[10px] text-[#2C241E] cursor-pointer"
                  >
                    OK
                  </button>
                ) : null}
              </div>
            ) : null}

            {/* Real User Name & Shelf Filter */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setShelfFilter('all')}
                  className={`pixel-btn px-3 py-1 font-pixel-ui text-[11px] font-bold ${
                    shelfFilter === 'all'
                      ? 'bg-[#6BAF5D] text-[#F9FAFB]'
                      : 'bg-[#F5E6D3] text-[#2C241E] dark:bg-[#2E2A25] dark:text-[#F5E6D3]'
                  }`}
                >
                  ALL ({allFridgeItems.length})
                </button>
                <button
                  type="button"
                  onClick={() => setShelfFilter('mine')}
                  className={`pixel-btn px-3 py-1 font-pixel-ui text-[11px] font-bold ${
                    shelfFilter === 'mine'
                      ? 'bg-[#6BAF5D] text-[#F9FAFB]'
                      : 'bg-[#F5E6D3] text-[#2C241E] dark:bg-[#2E2A25] dark:text-[#F5E6D3]'
                  }`}
                >
                  MINE ({allFridgeItems.filter((i) => i.ownerId === currentUid).length})
                </button>
                {memberEntries
                  .filter(([uid]) => uid !== currentUid)
                  .map(([uid, name]) => (
                    <button
                      key={uid}
                      type="button"
                      onClick={() => setShelfFilter(uid)}
                      className={`pixel-btn px-3 py-1 font-pixel-ui text-[11px] font-bold ${
                        shelfFilter === uid
                          ? 'bg-[#6BAF5D] text-[#F9FAFB]'
                          : 'bg-[#F5E6D3] text-[#2C241E] dark:bg-[#2E2A25] dark:text-[#F5E6D3]'
                      }`}
                    >
                      {String(name).toUpperCase()} (
                      {allFridgeItems.filter((i) => i.ownerId === uid).length})
                    </button>
                  ))}
              </div>

              <div className="flex items-center gap-1.5">
                <span className="font-pixel-ui text-[10px] font-bold text-[#B57A4E] dark:text-[#D9A773]">
                  YOU:
                </span>
                <input
                  type="text"
                  maxLength={14}
                  value={displayName}
                  onChange={(e) => onChangeDisplayName(e.target.value)}
                  aria-label="Your display name"
                  className="w-24 rounded border border-[#2C241E] bg-[#F5E6D3] px-2 py-0.5 font-pixel-ui text-[11px] font-bold text-[#2C241E] dark:border-[#463B32] dark:bg-[#181715] dark:text-[#F5E6D3]"
                />
              </div>
            </div>

            {/* Quick-Add Staples */}
            <div>
              <div className="mb-1.5 flex items-center gap-1.5 font-pixel-ui text-[11px] font-bold text-[#B57A4E] dark:text-[#D9A773]">
                <PixelSprite name="bag" size={14} />
                <span>QUICK ADD</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_ADD_PRESETS.map((preset) => {
                  const meta = INGREDIENT_CATALOG[preset.key];
                  return (
                    <button
                      key={preset.key}
                      type="button"
                      onClick={() => onQuickAdd(preset.key, preset.qty)}
                      className="pixel-btn bg-[#F5E6D3] px-2.5 py-1 font-pixel-ui text-[11px] font-bold text-[#2C241E] hover:bg-[#A7D8FF] dark:bg-[#2E2A25] dark:text-[#F5E6D3]"
                    >
                      <PixelSprite name={meta?.sprite || 'dish'} size={13} />
                      <span>{preset.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {expiringItems.length > 0 ? (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border-2 border-[#2C241E] bg-[#FFF3D6] px-3 py-2 dark:border-[#463B32] dark:bg-[#332619]">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="rounded bg-[#E4574F] px-2 py-0.5 font-pixel text-[9px] text-[#F9FAFB]">
                  RESCUE +25 XP
                </span>
                <span className="font-pixel-ui text-xs font-bold text-[#2C241E] dark:text-[#F5E6D3]">
                  {expiringItems.map((e) => e.name).join(', ')}
                </span>
              </div>
              <button
                type="button"
                onClick={onOpenRescueRecipes}
                className="pixel-btn bg-[#6BAF5D] px-3 py-1 font-pixel-ui text-[11px] font-bold text-[#F9FAFB]"
              >
                <PixelSprite name="flame" size={13} />
                <span>RESCUE</span>
              </button>
            </div>
          ) : null}
        </section>
      </div>

      {/* 9-Slot Quick Hotbar */}
      <section className="pixel-box bg-[#B57A4E] p-3.5 text-[#F9FAFB]">
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <PixelSprite name="star" size={17} />
            <h2 className="font-pixel text-[11px] text-[#F9FAFB]">
              HOTBAR ({hotbarItems.length}/9)
            </h2>
          </div>
          <button
            type="button"
            data-sfx="custom"
            onClick={onOpenScanner}
            title="Scan ingredients with camera or receipt photo"
            className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#F5E6D3]/85 bg-transparent px-3 py-1 font-pixel-ui text-[11px] font-bold text-[#F9FAFB] transition-colors hover:bg-[#F5E6D3]/15 active:translate-y-0.5 cursor-pointer"
          >
            <PixelSprite name="camera" size={14} />
            <span>SCAN</span>
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2 sm:grid-cols-9">
          {Array.from({ length: 9 }).map((_, idx) => {
            const item = hotbarItems[idx];
            if (!item) {
              return (
                <div
                  key={idx}
                  className="pixel-slot flex min-h-[66px] flex-col items-center justify-center bg-[#7D4E2D]/55 p-1 text-center"
                >
                  <span className="font-pixel text-[9px] text-[#F5E6D3]/60">{idx + 1}</span>
                </div>
              );
            }
            const badge = formatExpiryBadge(item.expiryHours);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTogglePin(item.id)}
                title={`Unpin ${item.name}`}
                className="pixel-slot relative flex min-h-[66px] flex-col items-center justify-center bg-[#F5E6D3] p-1 text-[#2C241E] transition-transform hover:-translate-y-0.5 cursor-pointer dark:bg-[#2A2622] dark:text-[#F5E6D3]"
              >
                <span className="absolute left-1 top-0.5 font-pixel text-[8px] text-[#B57A4E]">
                  {idx + 1}
                </span>
                {badge.urgent ? (
                  <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-[#E4574F]" />
                ) : null}
                <PixelSprite name={item.sprite} size={22} />
                <span className="mt-0.5 w-full truncate text-center font-pixel-ui text-[9px] font-bold">
                  {item.name}
                </span>
                <span className="rounded bg-[#2C241E] px-1 font-pixel-ui text-[8px] font-bold text-[#F9FAFB]">
                  {item.qty} {item.unit}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Add Item Form with 1-Tap 1D / 3D / 7D Expiry Chips */}
      <section className="pixel-box bg-[#F9FAFB] p-4 dark:bg-[#24211E]">
        <div className="mb-3 flex items-center gap-2">
          <PixelSprite name="plus" size={17} />
          <h2 className="font-pixel text-[11px] text-[#2C241E] dark:text-[#F5E6D3]">
            ADD ITEM
          </h2>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-2.5 sm:grid-cols-12 sm:items-end">
          <div className="sm:col-span-3">
            <label className="mb-1 block font-pixel-ui text-[10px] font-bold">Preset</label>
            <select
              value={selectedPresetKey}
              onChange={(e) => handleSelectCatalogPreset(e.target.value)}
              className="w-full rounded-lg border-2 border-[#2C241E] bg-[#F5E6D3] px-2.5 py-2 text-xs font-medium text-[#2C241E] dark:border-[#463B32] dark:bg-[#2E2A25] dark:text-[#F5E6D3]"
            >
              <option value="custom">Custom</option>
              {Object.values(INGREDIENT_CATALOG).map((item) => (
                <option key={item.key} value={item.key}>
                  {item.name} ({item.unit})
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-3">
            <label className="mb-1 block font-pixel-ui text-[10px] font-bold">Name</label>
            <input
              type="text"
              required
              placeholder="Paneer, Milk..."
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              className="w-full rounded-lg border-2 border-[#2C241E] bg-[#F9FAFB] px-2.5 py-2 text-xs text-[#2C241E] dark:border-[#463B32] dark:bg-[#181715] dark:text-[#F5E6D3]"
            />
          </div>

          <div className="sm:col-span-1">
            <label className="mb-1 block font-pixel-ui text-[10px] font-bold">Qty</label>
            <input
              type="number"
              min="0.5"
              step="any"
              value={qtyInput}
              onChange={(e) => setQtyInput(e.target.value)}
              className="w-full rounded-lg border-2 border-[#2C241E] bg-[#F9FAFB] px-2 py-2 text-xs text-[#2C241E] dark:border-[#463B32] dark:bg-[#181715] dark:text-[#F5E6D3]"
            />
          </div>

          <div className="sm:col-span-1">
            <label className="mb-1 block font-pixel-ui text-[10px] font-bold">Unit</label>
            <input
              type="text"
              value={unitInput}
              onChange={(e) => setUnitInput(e.target.value)}
              className="w-full rounded-lg border-2 border-[#2C241E] bg-[#F9FAFB] px-2 py-2 text-xs text-[#2C241E] dark:border-[#463B32] dark:bg-[#181715] dark:text-[#F5E6D3]"
            />
          </div>

          <div className="sm:col-span-2">
            <div className="mb-1 font-pixel-ui text-[10px] font-bold">Expiry</div>
            <div className="flex gap-1">
              {EXPIRY_CHIPS.map((chip) => {
                const active = expiryDaysInput === chip.days;
                return (
                  <button
                    key={chip.days}
                    type="button"
                    onClick={() => setExpiryDaysInput(chip.days)}
                    className={`pixel-btn flex-1 py-1.5 font-pixel-ui text-[11px] font-bold ${
                      active
                        ? chip.days === 1
                          ? 'bg-[#E4574F] text-[#F9FAFB]'
                          : 'bg-[#6BAF5D] text-[#F9FAFB]'
                        : 'bg-[#F5E6D3] text-[#2C241E] dark:bg-[#2E2A25] dark:text-[#F5E6D3]'
                    }`}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:col-span-2">
            <button
              type="button"
              onClick={() => setSharedInput((s) => !s)}
              className={`pixel-btn px-2.5 py-2 font-pixel-ui text-[10px] font-bold ${
                sharedInput
                  ? 'bg-[#6BAF5D] text-[#F9FAFB]'
                  : 'bg-[#A7D8FF] text-[#2C241E]'
              }`}
            >
              {sharedInput ? 'SHARED' : 'MINE'}
            </button>
            <button
              type="submit"
              className="pixel-btn flex-1 bg-[#B57A4E] px-3 py-2 font-pixel-ui text-xs font-bold text-[#F9FAFB]"
            >
              ADD
            </button>
          </div>
        </form>
      </section>

      {/* Empty Fridge Onboarding OR Categorized Cards */}
      {visibleItems.length === 0 ? (
        <section className="pixel-box bg-[#F9FAFB] p-6 text-center dark:bg-[#24211E]">
          <PixelSprite name="fridge" size={44} />
          <h2 className="mt-3 font-pixel text-xs text-[#2C241E] dark:text-[#F5E6D3]">
            YOUR FRIDGE IS EMPTY
          </h2>
          <p className="mt-1 text-xs text-[#2C241E]/75 dark:text-[#F5E6D3]/75">
            Use Scan Ingredients above or tap Quick Add to stock your fridge and unlock recipes.
          </p>
        </section>
      ) : (
        <section className="space-y-5">
          {CATEGORIES.map((category) => {
            const itemsInCat = visibleItems.filter((item) => item.category === category);
            if (itemsInCat.length === 0) return null;

            return (
              <div key={category} className="space-y-2.5">
                <div className="flex items-center justify-between border-b-2 border-[#2C241E]/20 pb-1 dark:border-[#F5E6D3]/15">
                  <h3 className="font-pixel text-[11px] text-[#2C241E] dark:text-[#F5E6D3]">
                    {category.toUpperCase()}
                  </h3>
                  <span className="font-pixel-ui text-xs font-bold text-[#B57A4E] dark:text-[#D9A773]">
                    {itemsInCat.length}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {itemsInCat.map((item) => {
                    const badge = formatExpiryBadge(item.expiryHours);
                    const activeChipDays = getActiveExpiryChip(item.expiryHours);

                    return (
                      <div
                        key={item.id}
                        className="pixel-box-sm flex flex-col justify-between bg-[#F9FAFB] p-3 dark:bg-[#24211E]"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <div className="pixel-slot flex h-11 w-11 items-center justify-center bg-[#F5E6D3] dark:bg-[#1E1C19]">
                              <PixelSprite name={item.sprite} size={28} />
                            </div>
                            <div>
                              <div className="font-pixel-ui text-sm font-bold text-[#2C241E] dark:text-[#F5E6D3]">
                                {item.name}
                              </div>
                              <div className="mt-0.5 flex flex-wrap items-center gap-1">
                                <span
                                  className={`inline-block rounded px-1.5 py-0.5 font-pixel-ui text-[10px] font-bold ${
                                    badge.tier === 'urgent'
                                      ? 'bg-[#E4574F] text-[#F9FAFB]'
                                      : badge.tier === 'soon'
                                      ? 'bg-[#F5C443] text-[#2C241E]'
                                      : 'bg-[#6BAF5D]/20 text-[#437A39] dark:text-[#9AE087]'
                                  }`}
                                >
                                  {badge.label}
                                </span>

                                <button
                                  type="button"
                                  onClick={() => onToggleShared(item.id)}
                                  title="Toggle Mine vs Shared"
                                  className={`rounded border border-[#2C241E] px-1.5 py-0.5 font-pixel-ui text-[9px] font-bold cursor-pointer ${
                                    item.shared
                                      ? 'bg-[#6BAF5D] text-[#F9FAFB]'
                                      : 'bg-[#A7D8FF] text-[#2C241E]'
                                  }`}
                                >
                                  {item.shared ? 'SHARED' : 'MINE'}
                                </button>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onTogglePin(item.id)}
                              title={item.pinned ? 'Unpin' : 'Pin'}
                              className={`rounded border-2 border-[#2C241E] p-1 transition-colors cursor-pointer ${
                                item.pinned
                                  ? 'bg-[#F5C443]'
                                  : 'bg-[#F5E6D3] opacity-65 hover:opacity-100 dark:bg-[#2E2A25]'
                              }`}
                            >
                              <PixelSprite name="star" size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => onRemoveItem(item.id)}
                              title={`Remove ${item.name}`}
                              className="rounded border-2 border-[#2C241E] bg-[#F5E6D3] p-1 hover:bg-[#E4574F] cursor-pointer dark:bg-[#2E2A25]"
                            >
                              <PixelSprite name="trash" size={13} />
                            </button>
                          </div>
                        </div>

                        <div className="mt-2.5 flex items-center gap-1">
                          {EXPIRY_CHIPS.map((chip) => {
                            const isSelected = activeChipDays === chip.days;
                            return (
                              <button
                                key={chip.days}
                                type="button"
                                onClick={() => onSetExpiryDays(item.id, chip.days)}
                                className={`flex-1 rounded border border-[#2C241E] py-0.5 font-pixel-ui text-[10px] font-bold cursor-pointer ${
                                  isSelected
                                    ? chip.days === 1
                                      ? 'bg-[#E4574F] text-[#F9FAFB]'
                                      : 'bg-[#6BAF5D] text-[#F9FAFB]'
                                    : 'bg-[#F5E6D3] text-[#2C241E] opacity-75 hover:opacity-100 dark:bg-[#2E2A25] dark:text-[#F5E6D3]'
                                }`}
                              >
                                {chip.label}
                              </button>
                            );
                          })}
                        </div>

                        <div className="mt-2 flex items-center justify-between rounded-lg border-2 border-[#2C241E] bg-[#F5E6D3] px-2 py-1 dark:border-[#463B32] dark:bg-[#1E1C19]">
                          <button
                            type="button"
                            onClick={() => onStepQuantity(item.id, -1)}
                            aria-label={`Decrease ${item.name}`}
                            className="pixel-btn h-7 w-7 bg-[#F9FAFB] p-0 dark:bg-[#2E2A25]"
                          >
                            <PixelSprite name="minus" size={12} />
                          </button>
                          <div className="font-pixel-ui text-xs font-bold text-[#2C241E] dark:text-[#F5E6D3]">
                            {item.qty} {item.unit}
                          </div>
                          <button
                            type="button"
                            onClick={() => onStepQuantity(item.id, 1)}
                            aria-label={`Increase ${item.name}`}
                            className="pixel-btn h-7 w-7 bg-[#6BAF5D] p-0"
                          >
                            <PixelSprite name="plus" size={12} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </section>
      )}
    </div>
  );
}

export default FridgeScreen;
