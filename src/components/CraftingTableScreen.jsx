import React, { useMemo, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { PixelSprite } from './PixelSprite.jsx';
import { PixelDishImage } from './PixelDishImage.jsx';
import { INGREDIENT_CATALOG } from '../data/catalog.js';
import { evaluateCraftingGrid } from '../utils/matching.js';
import { sfx } from '../lib/soundFX.js';

const STARTER_COMBOS = [
  { label: 'Butter + Noodles', keys: ['butter', 'noodles'] },
  { label: 'Egg + Cheese', keys: ['egg', 'cheese'] },
  { label: 'Curd + Rice', keys: ['curd', 'rice'] },
  { label: 'Paneer + Tomato', keys: ['paneer', 'tomato'] },
];

export function CraftingTableScreen({
  fridgeItems,
  recipes,
  onSelectRecipe,
  onAddMissingToGrocery,
  groceryKeysSet,
}) {
  const [gridSlots, setGridSlots] = useState(Array(9).fill(null));
  const [selectedSlotIdx, setSelectedSlotIdx] = useState(null);
  const [paletteFilter, setPaletteFilter] = useState('all');

  const paletteItems = useMemo(() => {
    const fridgeByKey = new Map();
    for (const item of fridgeItems) {
      if (Number(item.qty) > 0 && !fridgeByKey.has(item.key)) {
        fridgeByKey.set(item.key, item);
      }
    }
    return Object.values(INGREDIENT_CATALOG)
      .map((meta) => ({
        ...meta,
        inFridge: fridgeByKey.has(meta.key),
        fridgeQty: fridgeByKey.get(meta.key)?.qty || 0,
        fridgeUnit: fridgeByKey.get(meta.key)?.unit || meta.unit,
      }))
      .sort((a, b) => Number(b.inFridge) - Number(a.inFridge));
  }, [fridgeItems]);

  const filteredPalette = useMemo(() => {
    if (paletteFilter === 'fridge') return paletteItems.filter((i) => i.inFridge);
    return paletteItems;
  }, [paletteItems, paletteFilter]);

  const craftResult = useMemo(
    () => evaluateCraftingGrid(gridSlots, recipes, fridgeItems),
    [gridSlots, recipes, fridgeItems]
  );

  const triggerHaptic = () => {
    try {
      if (Capacitor.isNativePlatform()) {
        Haptics.impact({ style: ImpactStyle.Light }).catch(() => {});
        return;
      }
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(20);
      }
    } catch {
      // Ignore unsupported vibration contexts
    }
  };

  const placeItemInGrid = (itemMeta, explicitIndex = null) => {
    let placed = false;
    setGridSlots((prev) => {
      const next = [...prev];
      const targetIdx =
        explicitIndex !== null
          ? explicitIndex
          : selectedSlotIdx !== null
          ? selectedSlotIdx
          : next.findIndex((s) => s === null);
      if (targetIdx === -1) return prev;
      next[targetIdx] = {
        key: itemMeta.key,
        name: itemMeta.name,
        sprite: itemMeta.sprite,
      };
      placed = true;
      return next;
    });
    if (placed) {
      sfx.craftPlace();
      triggerHaptic();
    }
    setSelectedSlotIdx(null);
  };

  const handleSlotClick = (idx) => {
    triggerHaptic();
    if (gridSlots[idx]) {
      sfx.click();
      setGridSlots((prev) => {
        const next = [...prev];
        next[idx] = null;
        return next;
      });
      setSelectedSlotIdx(null);
    } else {
      sfx.click();
      setSelectedSlotIdx((prev) => (prev === idx ? null : idx));
    }
  };

  const handleDropOnSlot = (e, idx) => {
    e.preventDefault();
    const key = e.dataTransfer.getData('text/plain');
    if (key && INGREDIENT_CATALOG[key]) {
      placeItemInGrid(INGREDIENT_CATALOG[key], idx);
    }
  };

  const applyStarterCombo = (keys) => {
    const next = Array(9).fill(null);
    keys.forEach((k, i) => {
      const meta = INGREDIENT_CATALOG[k];
      if (meta && i < 9) {
        next[i] = { key: meta.key, name: meta.name, sprite: meta.sprite };
      }
    });
    sfx.craftPlace();
    triggerHaptic();
    setGridSlots(next);
    setSelectedSlotIdx(null);
  };

  const clearGrid = () => {
    setGridSlots(Array(9).fill(null));
    setSelectedSlotIdx(null);
  };

  const placedCount = gridSlots.filter(Boolean).length;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Oak 3x3 Crafting Table + Palette */}
        <section className="pixel-box bg-[#B57A4E] p-4 sm:p-5 text-[#F9FAFB] lg:col-span-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <PixelSprite name="craft" size={22} />
              <div>
                <h1 className="font-pixel text-xs sm:text-sm text-[#F9FAFB]">CRAFT</h1>
                <p className="font-pixel-ui text-[11px] text-[#F5E6D3]">
                  Drop 1 or more ingredients on the grid to match a dish.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={clearGrid}
              disabled={placedCount === 0}
              className="pixel-btn bg-[#F5E6D3] px-3 py-1 font-pixel-ui text-[11px] font-bold text-[#2C241E]"
            >
              CLEAR
            </button>
          </div>

          <div className="mx-auto max-w-[290px] rounded-xl border-2 border-[#2C241E] bg-[#7D4E2D] p-3 shadow-inner">
            <div className="grid grid-cols-3 gap-2.5">
              {gridSlots.map((slot, idx) => {
                const isSelected = selectedSlotIdx === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSlotClick(idx)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => handleDropOnSlot(e, idx)}
                    title={slot ? slot.name : `Slot ${idx + 1}`}
                    className={`pixel-slot flex aspect-square flex-col items-center justify-center p-1.5 transition-transform hover:scale-[1.03] cursor-pointer ${
                      isSelected
                        ? 'bg-[#A7D8FF] ring-2 ring-[#F9FAFB]'
                        : slot
                        ? 'bg-[#F5E6D3] dark:bg-[#2E2A25]'
                        : 'bg-[#D9A773]/65'
                    }`}
                  >
                    {slot ? (
                      <>
                        <PixelSprite name={slot.sprite} size={34} />
                        <span className="mt-1 w-full truncate text-center font-pixel-ui text-[9px] font-bold text-[#2C241E] dark:text-[#F5E6D3]">
                          {slot.name}
                        </span>
                      </>
                    ) : (
                      <span className="font-pixel text-[10px] text-[#2C241E]/45">
                        {isSelected ? '+' : idx + 1}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Starter Combos */}
          <div className="mt-4 flex flex-wrap items-center gap-1.5">
            {STARTER_COMBOS.map((combo) => (
              <button
                key={combo.label}
                type="button"
                data-sfx="custom"
                onClick={() => applyStarterCombo(combo.keys)}
                className="pixel-btn bg-[#F5E6D3] px-2.5 py-1 font-pixel-ui text-[10px] font-bold text-[#2C241E]"
              >
                {combo.label}
              </button>
            ))}
          </div>

          {/* Ingredient Palette */}
          <div className="mt-4 rounded-xl border-2 border-[#2C241E] bg-[#F9FAFB] p-3 text-[#2C241E] dark:border-[#463B32] dark:bg-[#22201D] dark:text-[#F5E6D3]">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="font-pixel-ui text-xs font-bold">INGREDIENTS</span>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setPaletteFilter('all')}
                  className={`rounded border border-[#2C241E] px-2 py-0.5 font-pixel-ui text-[10px] font-bold cursor-pointer ${
                    paletteFilter === 'all'
                      ? 'bg-[#6BAF5D] text-[#F9FAFB]'
                      : 'bg-[#F5E6D3] text-[#2C241E]'
                  }`}
                >
                  ALL ({paletteItems.length})
                </button>
                <button
                  type="button"
                  onClick={() => setPaletteFilter('fridge')}
                  className={`rounded border border-[#2C241E] px-2 py-0.5 font-pixel-ui text-[10px] font-bold cursor-pointer ${
                    paletteFilter === 'fridge'
                      ? 'bg-[#6BAF5D] text-[#F9FAFB]'
                      : 'bg-[#F5E6D3] text-[#2C241E]'
                  }`}
                >
                  IN FRIDGE ({paletteItems.filter((i) => i.inFridge).length})
                </button>
              </div>
            </div>

            <div className="grid max-h-[250px] grid-cols-3 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-4">
              {filteredPalette.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  draggable
                  onDragStart={(e) => e.dataTransfer.setData('text/plain', item.key)}
                  onClick={() => placeItemInGrid(item)}
                  className={`pixel-slot flex flex-col items-center justify-center p-2 text-center transition-transform hover:-translate-y-0.5 cursor-pointer ${
                    item.inFridge
                      ? 'bg-[#F5E6D3] dark:bg-[#2E2A25]'
                      : 'bg-[#F9FAFB] opacity-75 dark:bg-[#191714]'
                  }`}
                >
                  <PixelSprite name={item.sprite} size={24} />
                  <span className="mt-1 w-full truncate font-pixel-ui text-[10px] font-bold">
                    {item.name}
                  </span>
                  <span
                    className={`mt-0.5 rounded px-1 font-pixel-ui text-[9px] font-bold ${
                      item.inFridge
                        ? 'bg-[#6BAF5D] text-[#F9FAFB]'
                        : 'bg-[#2C241E]/15 text-[#2C241E] dark:bg-[#463B32] dark:text-[#F5E6D3]'
                    }`}
                  >
                    {item.inFridge ? `${item.fridgeQty} ${item.fridgeUnit}` : 'NEED'}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Right: Output & Candidates */}
        <section className="space-y-4 lg:col-span-6">
          <div className="pixel-box bg-[#F9FAFB] p-4 sm:p-5 dark:bg-[#24211E]">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <PixelSprite name="dish" size={20} />
                <h2 className="font-pixel text-xs text-[#2C241E] dark:text-[#F5E6D3]">
                  MATCH
                </h2>
              </div>
              <span className="pixel-box-sm bg-[#A7D8FF] px-2.5 py-0.5 font-pixel-ui text-[11px] font-bold text-[#2C241E]">
                {craftResult.placedKeys.length} PLACED
              </span>
            </div>

            {!craftResult.bestMatch ? (
              <div className="pixel-slot bg-[#F5E6D3] p-8 text-center dark:bg-[#1D1B18]">
                <PixelSprite name="craft" size={36} />
                <p className="mt-3 font-pixel text-[10px] text-[#2C241E] dark:text-[#F5E6D3]">
                  DROP ITEMS TO CRAFT
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="rounded-xl border-2 border-[#2C241E] bg-[#F5E6D3] p-4 dark:border-[#463B32] dark:bg-[#1E1C19]">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <span className="pixel-box-sm bg-[#6BAF5D] px-2.5 py-0.5 font-pixel text-[9px] text-[#F9FAFB]">
                      BEST MATCH
                    </span>
                    <span
                      className={`pixel-box-sm px-2.5 py-0.5 font-pixel-ui text-xs font-bold ${
                        craftResult.bestMatch.isReady
                          ? 'bg-[#6BAF5D] text-[#F9FAFB]'
                          : 'bg-[#A7D8FF] text-[#2C241E]'
                      }`}
                    >
                      {craftResult.bestMatch.matchPct}% IN FRIDGE
                    </span>
                  </div>

                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <div className="w-full shrink-0 sm:w-44">
                      <PixelDishImage dish={craftResult.bestMatch.recipe} variant="card" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-pixel text-xs sm:text-sm text-[#2C241E] dark:text-[#F5E6D3]">
                        {craftResult.bestMatch.recipe.title}
                      </h3>
                      <div className="mt-2 flex flex-wrap gap-1.5 font-pixel-ui text-[10px] font-bold">
                        <span className="rounded border border-[#2C241E] bg-[#F9FAFB] px-2 py-0.5 text-[#2C241E]">
                          {craftResult.bestMatch.recipe.cookTimeLabel}
                        </span>
                        <span className="rounded border border-[#2C241E] bg-[#6BAF5D] px-2 py-0.5 text-[#F9FAFB]">
                          {craftResult.bestMatch.recipe.nutrition.kcal} kCal
                        </span>
                        <span className="rounded border border-[#2C241E] bg-[#F5C443] px-2 py-0.5 text-[#2C241E]">
                          +{craftResult.bestMatch.recipe.xp} XP
                        </span>
                      </div>
                    </div>
                  </div>

                  {craftResult.bestMatch.missingItems.length > 0 ? (
                    <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-[#2C241E]/20 pt-2.5 dark:border-[#F5E6D3]/20">
                      <span className="font-pixel-ui text-[10px] font-bold text-[#B57A4E] dark:text-[#D9A773]">
                        NEED:
                      </span>
                      {craftResult.bestMatch.missingItems.map((m) => {
                        const inList = groceryKeysSet.has(m.key);
                        return (
                          <button
                            key={m.key}
                            type="button"
                            onClick={() =>
                              onAddMissingToGrocery(m, craftResult.bestMatch.recipe.title)
                            }
                            disabled={inList}
                            className={`inline-flex items-center gap-1 rounded border-2 border-[#2C241E] px-2 py-0.5 font-pixel-ui text-[10px] font-bold cursor-pointer ${
                              inList
                                ? 'bg-[#6BAF5D]/30 text-[#2C241E] dark:text-[#F5E6D3]'
                                : 'bg-[#F9FAFB] text-[#2C241E] hover:bg-[#A7D8FF]'
                            }`}
                          >
                            <PixelSprite name={m.sprite} size={12} />
                            <span>{m.name}</span>
                            <span className="text-[#437A39]">
                              {inList ? 'LISTED' : '+LIST'}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="mt-3 font-pixel-ui text-xs font-bold text-[#437A39] dark:text-[#9AE087]">
                      100% READY
                    </div>
                  )}

                  <div className="mt-3 flex justify-end">
                    <button
                      type="button"
                      onClick={() => onSelectRecipe(craftResult.bestMatch.recipe)}
                      className="pixel-btn bg-[#6BAF5D] px-4 py-2 font-pixel-ui text-xs font-bold text-[#F9FAFB]"
                    >
                      <PixelSprite name="book" size={15} />
                      <span>RECIPE</span>
                    </button>
                  </div>
                </div>

                {craftResult.candidates.length > 0 ? (
                  <div>
                    <h3 className="mb-2 font-pixel-ui text-xs font-bold uppercase text-[#B57A4E] dark:text-[#D9A773]">
                      MORE MATCHES ({craftResult.candidates.length})
                    </h3>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {craftResult.candidates.map((cand) => (
                        <button
                          key={cand.recipe.id}
                          type="button"
                          onClick={() => onSelectRecipe(cand.recipe)}
                          className="pixel-box-sm flex items-center gap-2.5 bg-[#F5E6D3] p-2.5 text-left transition-transform hover:-translate-y-0.5 cursor-pointer dark:bg-[#2E2A25]"
                        >
                          <PixelDishImage dish={cand.recipe} variant="thumb" />
                          <div className="min-w-0 flex-1">
                            <div className="truncate font-pixel-ui text-xs font-bold text-[#2C241E] dark:text-[#F5E6D3]">
                              {cand.recipe.title}
                            </div>
                            <div className="mt-1 flex items-center gap-2 font-pixel-ui text-[10px]">
                              <span className="rounded bg-[#6BAF5D] px-1.5 py-0.5 font-bold text-[#F9FAFB]">
                                {cand.matchPct}%
                              </span>
                              <span className="text-[#2C241E]/75 dark:text-[#F5E6D3]/75">
                                {cand.recipe.cookTimeLabel}
                              </span>
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

export default CraftingTableScreen;
