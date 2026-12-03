import React, { useEffect, useState } from 'react';
import { PixelSprite } from './PixelSprite.jsx';
import { PixelDishImage } from './PixelDishImage.jsx';
import { CookingScene } from './CookingScene.jsx';
import { EQUIPMENT_OPTIONS } from '../data/catalog.js';

function formatTimer(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function RecipeDetailModal({
  recipe,
  matchInfo,
  isSaved,
  isCustomized = false,
  onToggleSave,
  onEditRecipe,
  onClose,
  onMarkCooked,
  onAddMissingToGrocery,
  groceryKeysSet,
}) {
  const [cookMode, setCookMode] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);
  const [timerLeft, setTimerLeft] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);

  const steps = recipe?.steps || [];
  const currentStep = steps[stepIdx] || null;

  useEffect(() => {
    setCookMode(false);
    setStepIdx(0);
    setTimerRunning(false);
    setTimerLeft(recipe?.steps?.[0]?.timerSeconds || 0);
  }, [recipe]);

  useEffect(() => {
    if (!cookMode) return;
    setTimerRunning(false);
    setTimerLeft(steps[stepIdx]?.timerSeconds || 0);
  }, [cookMode, stepIdx, steps]);

  useEffect(() => {
    if (!timerRunning || timerLeft <= 0) return;
    const id = setInterval(() => {
      setTimerLeft((t) => {
        if (t <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning, timerLeft]);

  if (!recipe) return null;

  const missingSet = new Set((matchInfo?.missingItems || []).map((m) => m.key));
  const ingredientsSummary = recipe.ingredients
    .map((ing) => `${ing.name} (${ing.qty} ${ing.unit})`)
    .join(', ');

  const shareText = [
    `CookCraft Recipe: ${recipe.title}`,
    `Cook Time: ${recipe.cookTimeLabel} | Servings: ${recipe.servings} | ${recipe.nutrition.kcal} kCal`,
    `Ingredients: ${ingredientsSummary}`,
    `Steps:`,
    ...steps.map((s, i) => `${i + 1}. ${s.text}`),
  ].join('\n');

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
  const gearTags = EQUIPMENT_OPTIONS.filter((e) => recipe.equipment.includes(e.id));

  // Full-Screen Step-by-Step Cook Mode Overlay
  if (cookMode) {
    const progressPct = Math.round(((stepIdx + 1) / Math.max(1, steps.length)) * 100);
    const hasTimer = (currentStep?.timerSeconds || 0) > 0;

    return (
      <div
        className="fixed inset-0 z-50 flex flex-col justify-between bg-[#F5E6D3] p-4 sm:p-8 dark:bg-[#181715]"
        role="dialog"
        aria-modal="true"
        aria-label={`Cook Mode: ${recipe.title}`}
      >
        {/* Top Bar */}
        <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <PixelSprite name={recipe.iconSprite} size={28} />
            <div>
              <div className="font-pixel text-xs sm:text-sm text-[#2C241E] dark:text-[#F5E6D3]">
                {recipe.title}
              </div>
              <div className="font-pixel-ui text-xs font-bold text-[#6BAF5D]">
                STEP {stepIdx + 1} OF {steps.length}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setCookMode(false)}
            className="pixel-btn bg-[#F9FAFB] px-3.5 py-2 font-pixel-ui text-xs font-bold text-[#2C241E]"
          >
            <PixelSprite name="close" size={14} />
            <span>EXIT COOK MODE</span>
          </button>
        </div>

        {/* Progress Bar + Active Step Card */}
        <div className="mx-auto my-auto w-full max-w-3xl space-y-5">
          <div className="h-4 w-full overflow-hidden rounded-lg border-2 border-[#2C241E] bg-[#F9FAFB] dark:border-[#463B32] dark:bg-[#24211E]">
            <div
              className="h-full bg-[#6BAF5D] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <div className="pixel-box bg-[#F9FAFB] p-5 sm:p-8 dark:bg-[#24211E]">
            <div className="grid gap-5 sm:grid-cols-[180px_1fr] sm:items-center">
              <CookingScene text={currentStep?.text} />
              <div>
                <div className="mb-3 inline-flex items-center gap-2 rounded-full border-2 border-[#2C241E] bg-[#A7D8FF] px-3 py-1 font-pixel text-[10px] text-[#2C241E]">
                  STEP {stepIdx + 1}
                </div>
                <p className="text-lg sm:text-2xl font-semibold leading-relaxed text-[#2C241E] dark:text-[#F5E6D3]">
                  {currentStep?.text}
                </p>
              </div>
            </div>

            {/* Step Timer */}
            {hasTimer ? (
              <div className="pixel-box-sm mt-6 flex flex-wrap items-center justify-between gap-3 bg-[#F5E6D3] p-4 dark:bg-[#1B1917]">
                <div className="flex items-center gap-3">
                  <PixelSprite name="clock" size={26} />
                  <div>
                    <div className="font-pixel-ui text-[11px] font-bold text-[#B57A4E] dark:text-[#D9A773]">
                      STEP TIMER
                    </div>
                    <div className="font-pixel text-lg text-[#2C241E] dark:text-[#F5E6D3]">
                      {formatTimer(timerLeft)}
                    </div>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setTimerRunning((r) => !r)}
                    className={`pixel-btn px-4 py-2 font-pixel-ui text-xs font-bold ${
                      timerRunning
                        ? 'bg-[#F5C443] text-[#2C241E]'
                        : 'bg-[#6BAF5D] text-[#F9FAFB]'
                    }`}
                  >
                    <PixelSprite name="play" size={14} />
                    <span>{timerRunning ? 'PAUSE' : timerLeft === 0 ? 'DONE' : 'START TIMER'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTimerRunning(false);
                      setTimerLeft(currentStep.timerSeconds);
                    }}
                    className="pixel-btn bg-[#F9FAFB] px-3 py-2 font-pixel-ui text-xs font-bold text-[#2C241E]"
                  >
                    RESET
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </div>

        {/* Navigation Footer */}
        <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-3">
          <button
            type="button"
            disabled={stepIdx === 0}
            onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
            className="pixel-btn bg-[#F9FAFB] px-5 py-3 font-pixel-ui text-xs font-bold text-[#2C241E]"
          >
            <PixelSprite name="arrow-left" size={16} />
            <span>PREV STEP</span>
          </button>

          {stepIdx < steps.length - 1 ? (
            <button
              type="button"
              onClick={() => setStepIdx((i) => Math.min(steps.length - 1, i + 1))}
              className="pixel-btn bg-[#6BAF5D] px-6 py-3 font-pixel-ui text-xs font-bold text-[#F9FAFB]"
            >
              <span>NEXT STEP</span>
              <PixelSprite name="arrow-right" size={16} />
            </button>
          ) : (
            <button
              type="button"
              data-sfx="custom"
              onClick={() => {
                onMarkCooked(recipe, matchInfo);
                setCookMode(false);
                onClose();
              }}
              className="pixel-btn bg-[#6BAF5D] px-5 py-3 font-pixel text-[10px] text-[#F9FAFB]"
            >
              <PixelSprite name="trophy" size={16} />
              <span>CRAFTED! +{recipe.xp + (matchInfo?.usesExpiring ? 25 : 0)} XP</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2C241E]/75 p-3 sm:p-5 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={recipe.title}
    >
      <div className="pixel-box relative max-h-[92vh] w-full max-w-4xl overflow-y-auto bg-[#F5E6D3] p-4 sm:p-6 dark:bg-[#1E1C19]">
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close recipe detail modal"
          className="pixel-btn absolute right-3 top-3 bg-[#F9FAFB] px-2.5 py-1.5 text-[#2C241E]"
        >
          <PixelSprite name="close" size={15} />
        </button>

        {/* Top Header: Top-Left Info + 4-Column Divider Bar paired with Top-Right PixelDishImage */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-12 md:items-center pr-8">
          {/* Top-left */}
          <div className="space-y-3 md:col-span-8">
            <div className="flex flex-wrap items-center gap-2">
              <span className="pixel-box-sm bg-[#A7D8FF] px-2.5 py-0.5 font-pixel-ui text-[11px] font-bold text-[#2C241E]">
                {recipe.cuisine.toUpperCase()}
              </span>
              {isCustomized ? (
                <span className="pixel-box-sm bg-[#6BAF5D] px-2.5 py-0.5 font-pixel-ui text-[11px] font-bold text-[#F9FAFB]">
                  MY VERSION
                </span>
              ) : null}
              {matchInfo?.usesExpiring ? (
                <span className="pixel-box-sm bg-[#E4574F] px-2.5 py-0.5 font-pixel-ui text-[11px] font-bold text-[#F9FAFB]">
                  RESCUE QUEST +25 BONUS XP
                </span>
              ) : null}
              {gearTags.map((g) => (
                <span
                  key={g.id}
                  className="inline-flex items-center gap-1 rounded border border-[#2C241E] bg-[#F9FAFB] px-2 py-0.5 font-pixel-ui text-[10px] font-bold text-[#2C241E]"
                >
                  <PixelSprite name={g.sprite} size={12} />
                  {g.tag}
                </span>
              ))}
            </div>

            <h2 className="font-pixel text-sm sm:text-lg leading-relaxed text-[#2C241E] dark:text-[#F5E6D3]">
              {recipe.title}
            </h2>

            <p className="text-sm text-[#2C241E]/85 dark:text-[#F5E6D3]/85">
              {recipe.description}
            </p>

            {/* Inline Ingredients summary */}
            <p className="text-xs sm:text-sm leading-relaxed text-[#2C241E] dark:text-[#F5E6D3]">
              <span className="font-pixel-ui font-bold text-[#B57A4E] dark:text-[#D9A773]">
                Ingredients:{' '}
              </span>
              {ingredientsSummary}
            </p>

            {/* 4-column divider bar: Cook Time | Servings | Recipe pixel icon | kCal in green */}
            <div className="pixel-box-sm grid grid-cols-2 divide-x-2 divide-y-2 divide-[#2C241E] overflow-hidden bg-[#F9FAFB] sm:grid-cols-4 sm:divide-y-0 dark:divide-[#463B32] dark:bg-[#26231F]">
              <div className="flex flex-col items-center justify-center p-2.5 text-center">
                <div className="flex items-center gap-1 font-pixel-ui text-[10px] text-[#B57A4E] dark:text-[#D9A773]">
                  <PixelSprite name="clock" size={14} />
                  <span>COOK TIME</span>
                </div>
                <div className="mt-1 font-pixel-ui text-xs font-bold text-[#2C241E] dark:text-[#F5E6D3]">
                  {recipe.cookTimeLabel}
                </div>
              </div>

              <div className="flex flex-col items-center justify-center p-2.5 text-center">
                <div className="font-pixel-ui text-[10px] text-[#B57A4E] dark:text-[#D9A773]">
                  SERVINGS
                </div>
                <div className="mt-1 font-pixel-ui text-xs font-bold text-[#2C241E] dark:text-[#F5E6D3]">
                  {recipe.servings} {recipe.servings === 1 ? 'Serving' : 'Servings'}
                </div>
              </div>

              <div className="flex flex-col items-center justify-center p-2 text-center">
                <PixelSprite name={recipe.iconSprite} size={26} title={recipe.title} />
                <span className="mt-0.5 font-pixel-ui text-[9px] font-bold text-[#B57A4E] dark:text-[#D9A773]">
                  {(recipe.category || recipe.cuisine || 'DISH').toUpperCase()}
                </span>
              </div>

              <div className="flex flex-col items-center justify-center p-2.5 text-center">
                <div className="font-pixel-ui text-[10px] text-[#6BAF5D]">ENERGY</div>
                <div className="mt-1 font-pixel text-xs text-[#6BAF5D]">
                  {recipe.nutrition.kcal} kCal
                </div>
              </div>
            </div>
          </div>

          {/* Top-right 16-bit Pixel Dish Illustration */}
          <div className="flex flex-col items-center justify-center md:col-span-4">
            <PixelDishImage dish={recipe} variant="detail" />
          </div>
        </div>

        {/* Bottom Framed Card: Left Numbered Recipe Steps & Stock + Right 4 Nutrition Tiles */}
        <div className="pixel-box mt-6 bg-[#F9FAFB] p-4 sm:p-5 dark:bg-[#26231F]">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left: Numbered Recipe steps */}
            <div className="space-y-4 lg:col-span-8">
              <div className="flex items-center justify-between border-b-2 border-[#2C241E]/15 pb-2 dark:border-[#F5E6D3]/15">
                <h3 className="font-pixel text-xs text-[#2C241E] dark:text-[#F5E6D3]">
                  RECIPE STEPS
                </h3>
                <span className="font-pixel-ui text-xs font-bold text-[#6BAF5D]">
                  {matchInfo?.matchPct ?? 0}% IN STOCK
                </span>
              </div>
              <p className="font-pixel-ui text-[10px] font-bold text-[#B57A4E] dark:text-[#D9A773]">
                TAP A STEP TO START COOK MODE
              </p>

              <ol className="space-y-3">
                {steps.map((step, idx) => (
                  <li key={idx}>
                    <button
                      type="button"
                      onClick={() => {
                        setStepIdx(idx);
                        setCookMode(true);
                      }}
                      aria-label={`Start cook mode at step ${idx + 1}`}
                      className="flex w-full cursor-pointer items-start gap-3 rounded-lg border border-[#2C241E]/20 bg-[#F5E6D3]/55 p-3 text-left transition hover:border-[#6BAF5D] hover:bg-[#6BAF5D]/15 dark:border-[#463B32] dark:bg-[#1D1B18] dark:hover:border-[#6BAF5D] dark:hover:bg-[#6BAF5D]/15"
                    >
                      <span className="pixel-box-sm flex h-7 w-7 shrink-0 items-center justify-center bg-[#6BAF5D] font-pixel text-[10px] text-[#F9FAFB]">
                        {idx + 1}
                      </span>
                      <span className="flex-1 text-sm leading-relaxed text-[#2C241E] dark:text-[#F5E6D3]">
                        {step.text}
                      </span>
                      <span className="mt-0.5 shrink-0 opacity-60">
                        <PixelSprite name="arrow-right" size={12} />
                      </span>
                    </button>
                  </li>
                ))}
              </ol>

              {/* Quick Ingredient Checklist with +LIST */}
              <div className="pt-2">
                <div className="mb-2 font-pixel-ui text-xs font-bold text-[#B57A4E] dark:text-[#D9A773]">
                  FRIDGE STOCK CHECK
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {recipe.ingredients.map((ing) => {
                    const isMissing = missingSet.has(ing.key);
                    const inList = groceryKeysSet.has(ing.key);
                    return (
                      <div
                        key={ing.key}
                        className={`inline-flex items-center gap-1.5 rounded-lg border-2 border-[#2C241E] px-2.5 py-1 font-pixel-ui text-[11px] font-bold ${
                          !isMissing
                            ? 'bg-[#6BAF5D]/20 text-[#2C241E] dark:text-[#F5E6D3]'
                            : 'bg-[#FFF3D6] text-[#2C241E] dark:bg-[#332719] dark:text-[#F5E6D3]'
                        }`}
                      >
                        <PixelSprite name={ing.sprite} size={14} />
                        <span>
                          {ing.name} ({ing.qty} {ing.unit})
                        </span>
                        {!isMissing ? (
                          <PixelSprite name="check" size={13} />
                        ) : (
                          <button
                            type="button"
                            disabled={inList}
                            onClick={() =>
                              onAddMissingToGrocery(
                                { ...ing, needQty: ing.qty },
                                recipe.title
                              )
                            }
                            className="ml-1 rounded bg-[#A7D8FF] px-1.5 py-0.5 text-[10px] text-[#2C241E] cursor-pointer disabled:opacity-60"
                          >
                            {inList ? 'LISTED' : '+LIST'}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right: 4 Nutrition Tiles (kCal, Protein, Fat, Carbs) */}
            <div className="space-y-3 lg:col-span-4">
              <h3 className="border-b-2 border-[#2C241E]/15 pb-2 font-pixel text-xs text-[#2C241E] dark:border-[#F5E6D3]/15 dark:text-[#F5E6D3]">
                NUTRITION
              </h3>
              <div className="grid grid-cols-2 gap-3">
                <div className="pixel-box-sm bg-[#6BAF5D]/20 p-3 text-center">
                  <div className="font-pixel-ui text-[11px] font-bold text-[#437A39] dark:text-[#9AE087]">
                    kCal
                  </div>
                  <div className="mt-1 font-pixel text-sm text-[#2C241E] dark:text-[#F5E6D3]">
                    {recipe.nutrition.kcal}
                  </div>
                </div>
                <div className="pixel-box-sm bg-[#A7D8FF]/35 p-3 text-center">
                  <div className="font-pixel-ui text-[11px] font-bold text-[#2C241E] dark:text-[#A7D8FF]">
                    Protein
                  </div>
                  <div className="mt-1 font-pixel text-sm text-[#2C241E] dark:text-[#F5E6D3]">
                    {recipe.nutrition.protein}
                  </div>
                </div>
                <div className="pixel-box-sm bg-[#F5E6D3] p-3 text-center dark:bg-[#2E2A25]">
                  <div className="font-pixel-ui text-[11px] font-bold text-[#B57A4E] dark:text-[#D9A773]">
                    Fat
                  </div>
                  <div className="mt-1 font-pixel text-sm text-[#2C241E] dark:text-[#F5E6D3]">
                    {recipe.nutrition.fat}
                  </div>
                </div>
                <div className="pixel-box-sm bg-[#F5E6D3] p-3 text-center dark:bg-[#2E2A25]">
                  <div className="font-pixel-ui text-[11px] font-bold text-[#B57A4E] dark:text-[#D9A773]">
                    Carbs
                  </div>
                  <div className="mt-1 font-pixel text-sm text-[#2C241E] dark:text-[#F5E6D3]">
                    {recipe.nutrition.carbs}
                  </div>
                </div>
              </div>

              <div className="pixel-slot bg-[#F5E6D3] p-3 text-xs text-[#2C241E] dark:bg-[#1D1B18] dark:text-[#F5E6D3]">
                <div className="font-pixel-ui font-bold text-[#6BAF5D]">
                  REWARD: +{recipe.xp} XP
                </div>
                {matchInfo?.usesExpiring ? (
                  <div className="mt-1 font-pixel-ui text-[11px] font-bold text-[#E4574F]">
                    RESCUE: +25 BONUS XP
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </div>

        {/* Action Footer */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="pixel-btn bg-[#6BAF5D] px-4 py-2.5 font-pixel-ui text-xs font-bold text-[#F9FAFB]"
            >
              <PixelSprite name="whatsapp" size={17} />
              <span>SHARE ON WHATSAPP</span>
            </a>

            <button
              type="button"
              onClick={() => onToggleSave(recipe.id)}
              className={`pixel-btn px-4 py-2.5 font-pixel-ui text-xs font-bold ${
                isSaved
                  ? 'bg-[#E4574F] text-[#F9FAFB]'
                  : 'bg-[#F9FAFB] text-[#2C241E]'
              }`}
            >
              <PixelSprite name="heart" size={16} />
              <span>{isSaved ? 'SAVED' : 'SAVE RECIPE'}</span>
            </button>

            <button
              type="button"
              onClick={onEditRecipe}
              className="pixel-btn bg-[#F5C443] px-4 py-2.5 font-pixel-ui text-xs font-bold text-[#2C241E]"
            >
              <PixelSprite name="doc" size={16} />
              <span>{isCustomized ? 'EDIT MY VERSION' : 'CUSTOMIZE RECIPE'}</span>
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setStepIdx(0);
                setCookMode(true);
              }}
              className="pixel-btn bg-[#A7D8FF] px-4 py-2.5 font-pixel-ui text-xs font-bold text-[#2C241E]"
            >
              <PixelSprite name="play" size={15} />
              <span>STEP-BY-STEP COOK MODE</span>
            </button>

            <button
              type="button"
              data-sfx="custom"
              onClick={() => {
                onMarkCooked(recipe, matchInfo);
                onClose();
              }}
              className="pixel-btn bg-[#B57A4E] px-4 py-2.5 font-pixel-ui text-xs font-bold text-[#F9FAFB]"
            >
              <PixelSprite name="trophy" size={16} />
              <span>
                CRAFTED! (+{recipe.xp + (matchInfo?.usesExpiring ? 25 : 0)} XP)
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default RecipeDetailModal;
