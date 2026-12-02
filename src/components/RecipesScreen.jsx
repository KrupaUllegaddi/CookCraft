import React, { useEffect, useMemo, useState } from 'react';
import { PixelSprite } from './PixelSprite.jsx';
import { PixelDishImage } from './PixelDishImage.jsx';
import { EQUIPMENT_OPTIONS } from '../data/catalog.js';

const FILTER_TABS = [
  'All',
  'Ready Now',
  'Rescue Quest',
  'Hostel Quick',
  'Street & Hostel',
  'Breakfast',
  'Indian Classics',
  'South Indian',
  'Sweet & Drinks',
];

export function RecipesScreen({
  matchedRecipesAll,
  selectedGear,
  savedRecipeIds,
  onToggleSaveRecipe,
  onSelectRecipe,
  onAddMissingToGrocery,
  groceryKeysSet,
  initialCategoryTab = 'All',
  rescueFocusKey = '',
  rescueTriggerId = 0,
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryTab, setCategoryTab] = useState(initialCategoryTab);
  const [gearOnly, setGearOnly] = useState(false);

  useEffect(() => {
    if (rescueTriggerId > 0 && initialCategoryTab) {
      setCategoryTab(initialCategoryTab);
    }
  }, [initialCategoryTab, rescueFocusKey, rescueTriggerId]);

  const filtered = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    const list = matchedRecipesAll.filter((m) => {
      if (gearOnly) {
        const compat =
          selectedGear.length === 0 ||
          (selectedGear.includes('no-cook') && selectedGear.length === 1
            ? m.recipe.equipment.includes('no-cook')
            : m.recipe.equipment.some((eq) => selectedGear.includes(eq)));
        if (!compat) return false;
      }

      if (categoryTab === 'Ready Now' && !m.isReady) return false;
      else if (categoryTab === 'Rescue Quest' && !m.usesExpiring) return false;
      else if (
        categoryTab !== 'All' &&
        categoryTab !== 'Ready Now' &&
        categoryTab !== 'Rescue Quest' &&
        m.recipe.category !== categoryTab
      ) {
        return false;
      }

      if (q) {
        const hay = `${m.recipe.title} ${m.recipe.cuisine} ${m.recipe.category} ${m.recipe.ingredients
          .map((i) => i.name)
          .join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });

    if (rescueFocusKey && categoryTab === 'Rescue Quest') {
      return [...list].sort((a, b) => {
        const aHas = a.recipe.ingredients.some((i) => i.key === rescueFocusKey);
        const bHas = b.recipe.ingredients.some((i) => i.key === rescueFocusKey);
        return Number(bHas) - Number(aHas);
      });
    }
    return list;
  }, [matchedRecipesAll, gearOnly, selectedGear, categoryTab, searchTerm, rescueFocusKey]);

  return (
    <div className="space-y-5">
      {/* Header & Live Search */}
      <section className="pixel-box bg-[#F9FAFB] p-4 sm:p-5 dark:bg-[#24211E]">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-2.5">
            <PixelSprite name="book" size={22} />
            <div>
              <h1 className="font-pixel text-xs sm:text-sm text-[#2C241E] dark:text-[#F5E6D3]">
                RECIPES ({matchedRecipesAll.length})
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex items-center">
              <span className="pointer-events-none absolute left-2.5">
                <PixelSprite name="search" size={16} />
              </span>
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search dish or ingredient..."
                className="w-56 rounded-full border-2 border-[#2C241E] bg-[#F5E6D3] py-1.5 pl-8 pr-3 text-sm text-[#2C241E] dark:border-[#463B32] dark:bg-[#181715] dark:text-[#F5E6D3]"
              />
            </div>

            <button
              type="button"
              onClick={() => setGearOnly((v) => !v)}
              className={`pixel-btn px-3 py-1.5 font-pixel-ui text-[11px] font-bold ${
                gearOnly
                  ? 'bg-[#6BAF5D] text-[#F9FAFB]'
                  : 'bg-[#F5E6D3] text-[#2C241E] dark:bg-[#2E2A25] dark:text-[#F5E6D3]'
              }`}
            >
              <PixelSprite name="kettle" size={15} />
              <span>MY GEAR</span>
            </button>
          </div>
        </div>

        <div className="mt-3.5 flex flex-wrap gap-1.5">
          {FILTER_TABS.map((tab) => {
            const active = categoryTab === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setCategoryTab(tab)}
                className={`pixel-btn px-3 py-1 font-pixel-ui text-[11px] font-bold ${
                  active
                    ? 'bg-[#2C241E] text-[#F9FAFB]'
                    : 'bg-[#F5E6D3] text-[#2C241E] dark:bg-[#2E2A25] dark:text-[#F5E6D3]'
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>
      </section>

      {filtered.length === 0 ? (
        <div className="pixel-box bg-[#F9FAFB] p-6 text-center dark:bg-[#24211E]">
          <PixelSprite name="search" size={28} />
          <p className="mt-2 font-pixel-ui text-xs font-bold">
            No matching recipes.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((match) => {
            const { recipe, matchPct, isReady, missingItems, usesExpiring } = match;
            const isSaved = savedRecipeIds.includes(recipe.id);
            const firstGear = EQUIPMENT_OPTIONS.find((eq) => recipe.equipment.includes(eq.id));

            return (
              <article
                key={recipe.id}
                className="pixel-box flex flex-col justify-between gap-3 bg-[#F9FAFB] p-4 transition-transform hover:-translate-y-0.5 dark:bg-[#24211E]"
              >
                <div className="min-w-0">
                  <div className="mb-2.5 flex items-center justify-between gap-1.5">
                    <span
                      className={`rounded border-2 border-[#2C241E] px-2 py-0.5 font-pixel-ui text-[10px] font-bold ${
                        isReady
                          ? 'bg-[#6BAF5D] text-[#F9FAFB]'
                          : 'bg-[#A7D8FF] text-[#2C241E]'
                      }`}
                    >
                      {isReady ? '100% READY' : `${matchPct}%`}
                    </span>

                    <div className="flex items-center gap-1">
                      {usesExpiring ? (
                        <span className="rounded border border-[#2C241E] bg-[#E4574F] px-1.5 py-0.5 font-pixel-ui text-[9px] font-bold text-[#F9FAFB]">
                          RESCUE
                        </span>
                      ) : null}
                      <span className="rounded border border-[#2C241E] bg-[#F5E6D3] px-1.5 py-0.5 font-pixel-ui text-[10px] font-bold text-[#2C241E]">
                        +{recipe.xp} XP
                      </span>
                      <button
                        type="button"
                        onClick={() => onToggleSaveRecipe(recipe.id)}
                        aria-label={isSaved ? `Unsave ${recipe.title}` : `Save ${recipe.title}`}
                        className={`rounded border-2 border-[#2C241E] p-1 cursor-pointer ${
                          isSaved ? 'bg-[#E4574F]/20' : 'bg-[#F5E6D3] dark:bg-[#2E2A25]'
                        }`}
                      >
                        <PixelSprite name={isSaved ? 'heart' : 'star'} size={14} />
                      </button>
                    </div>
                  </div>

                  {/* 16-Bit Pixel-Art Dish Illustration */}
                  <button
                    type="button"
                    onClick={() => onSelectRecipe(recipe)}
                    className="mb-2.5 block w-full cursor-pointer"
                  >
                    <PixelDishImage dish={recipe} variant="card" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onSelectRecipe(recipe)}
                    className="text-left font-pixel text-[11px] leading-snug text-[#2C241E] hover:text-[#6BAF5D] cursor-pointer dark:text-[#F5E6D3]"
                  >
                    {recipe.title}
                  </button>

                  <div className="mt-2 flex flex-wrap items-center gap-1.5 font-pixel-ui text-[10px] font-bold">
                    <span className="inline-flex items-center gap-1 rounded bg-[#F5E6D3] px-1.5 py-0.5 text-[#2C241E] dark:bg-[#2E2A25] dark:text-[#F5E6D3]">
                      <PixelSprite name="clock" size={11} />
                      {recipe.cookTimeLabel}
                    </span>
                    <span className="text-[#6BAF5D]">{recipe.nutrition.kcal} kCal</span>
                    {firstGear ? (
                      <span className="inline-flex items-center gap-1 rounded bg-[#A7D8FF]/50 px-1.5 py-0.5 text-[#2C241E] dark:text-[#F5E6D3]">
                        <PixelSprite name={firstGear.sprite} size={11} />
                        {firstGear.tag}
                      </span>
                    ) : null}
                  </div>

                  <div className="mt-2 truncate font-pixel-ui text-[11px] font-bold">
                    {missingItems.length > 0 ? (
                      <span className="text-[#B57A4E] dark:text-[#D9A773]">
                        Need: {missingItems.map((m) => m.name).join(', ')}
                      </span>
                    ) : (
                      <span className="text-[#437A39] dark:text-[#9AE087]">Ready to cook</span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 border-t border-[#2C241E]/15 pt-3 pb-0.5 dark:border-[#F5E6D3]/15">
                  <button
                    type="button"
                    onClick={() => onSelectRecipe(recipe)}
                    className="pixel-btn min-w-0 flex-1 bg-[#6BAF5D] px-3 py-2 font-pixel-ui text-[11px] font-bold text-[#F9FAFB]"
                  >
                    RECIPE
                  </button>
                  {missingItems.length > 0 ? (
                    <button
                      type="button"
                      onClick={() =>
                        missingItems.forEach((m) => {
                          if (!groceryKeysSet.has(m.key)) {
                            onAddMissingToGrocery(m, recipe.title);
                          }
                        })
                      }
                      title="Add missing items to grocery list"
                      className="pixel-btn shrink-0 bg-[#A7D8FF] px-3 py-2 font-pixel-ui text-[10px] font-bold text-[#2C241E]"
                    >
                      +LIST
                    </button>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default RecipesScreen;
