import React, { useEffect, useState } from 'react';
import { PixelSprite } from './PixelSprite.jsx';
import { resolveIngredientMeta } from '../data/catalog.js';

const MAX_INGREDIENTS = 20;
const MAX_STEPS = 15;

function toInt(value, min, max, fallback) {
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.max(min, Math.min(max, parsed));
}

function emptyIngredient() {
  return { key: '', name: '', qty: '1', unit: 'pcs', sprite: 'dish' };
}

export function RecipeEditModal({ recipe, isCustomized, onSave, onReset, onClose }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [servings, setServings] = useState('2');
  const [cookTime, setCookTime] = useState('15');
  const [ingredients, setIngredients] = useState([]);
  const [steps, setSteps] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!recipe) return;
    setTitle(recipe.title || '');
    setDescription(recipe.description || '');
    setServings(String(recipe.servings ?? 2));
    setCookTime(String(recipe.cookTimeMinutes ?? 15));
    setIngredients(
      (recipe.ingredients || []).map((ing) => ({
        key: ing.key || '',
        name: ing.name || '',
        qty: String(ing.qty ?? ''),
        unit: ing.unit || 'pcs',
        sprite: ing.sprite || resolveIngredientMeta(ing.name || '').sprite,
      }))
    );
    setSteps(
      (recipe.steps || []).map((step) => ({
        text: step.text || '',
        timerSeconds: Number(step.timerSeconds) || 0,
      }))
    );
    setError('');
  }, [recipe]);

  if (!recipe) return null;

  const updateIngredient = (index, patch) => {
    setIngredients((prev) => prev.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  };

  const addIngredient = () => {
    setIngredients((prev) => (prev.length >= MAX_INGREDIENTS ? prev : [...prev, emptyIngredient()]));
  };

  const removeIngredient = (index) => {
    setIngredients((prev) => prev.filter((_, i) => i !== index));
  };

  const updateStep = (index, patch) => {
    setSteps((prev) => prev.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  };

  const addStep = () => {
    setSteps((prev) => (prev.length >= MAX_STEPS ? prev : [...prev, { text: '', timerSeconds: 0 }]));
  };

  const removeStep = (index) => {
    setSteps((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError('Give your recipe a name first.');
      return;
    }

    const cleanIngredients = ingredients
      .map((row) => {
        const name = String(row.name || '').trim();
        if (!name) return null;
        const meta = resolveIngredientMeta(name);
        const qty = Number(row.qty);
        return {
          key: meta.key,
          name: name.slice(0, 50),
          qty: Math.max(0.1, Math.min(10000, Number.isFinite(qty) ? Math.round(qty * 100) / 100 : 1)),
          unit: String(row.unit || meta.unit || 'pcs').trim().slice(0, 12) || 'pcs',
          sprite: meta.sprite || row.sprite || 'dish',
        };
      })
      .filter(Boolean);

    if (!cleanIngredients.length) {
      setError('Add at least one ingredient.');
      return;
    }

    const cleanSteps = steps
      .map((row) => ({
        text: String(row.text || '').trim().slice(0, 400),
        timerSeconds: Math.max(0, Math.min(3600, Math.round(Number(row.timerSeconds) || 0))),
      }))
      .filter((row) => row.text);

    if (!cleanSteps.length) {
      setError('Add at least one cooking step.');
      return;
    }

    const minutes = toInt(cookTime, 1, 240, 15);
    const nextRecipe = {
      ...recipe,
      title: cleanTitle.slice(0, 80),
      description: description.trim().slice(0, 300),
      servings: toInt(servings, 1, 12, 2),
      cookTimeMinutes: minutes,
      cookTimeLabel: `${minutes} min`,
      ingredients: cleanIngredients,
      steps: cleanSteps,
      source: 'custom',
      customized: true,
      updatedAt: Date.now(),
    };

    onSave?.(nextRecipe);
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-[#2C241E]/80 p-2 sm:p-5 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={`Customize ${recipe.title}`}
    >
      <form
        onSubmit={handleSubmit}
        className="pixel-box relative max-h-[94vh] w-full max-w-3xl overflow-y-auto bg-[#F5E6D3] p-4 sm:p-6 dark:bg-[#1E1C19]"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close recipe editor"
          className="pixel-btn absolute right-3 top-3 bg-[#F9FAFB] px-2.5 py-1.5 text-[#2C241E]"
        >
          <PixelSprite name="close" size={15} />
        </button>

        <div className="flex items-center gap-2 pr-10">
          <PixelSprite name="doc" size={24} />
          <div>
            <h2 className="font-pixel text-xs sm:text-sm text-[#2C241E] dark:text-[#F5E6D3]">
              CUSTOMIZE RECIPE
            </h2>
            <p className="mt-1 font-pixel-ui text-[10px] font-bold text-[#8A6A4A] dark:text-[#B9A48C]">
              Your version is saved to this kitchen.
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="block sm:col-span-2">
            <span className="font-pixel-ui text-[11px] font-bold text-[#B57A4E] dark:text-[#D9A773]">
              DISH NAME
            </span>
            <input
              type="text"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={80}
              className="mt-1 w-full rounded-lg border-2 border-[#2C241E] bg-[#FFFDF7] px-2.5 py-2 font-pixel-ui text-xs font-bold text-[#2C241E] outline-none focus:border-[#6BAF5D] dark:border-[#463B32] dark:bg-[#1B1917] dark:text-[#F5E6D3]"
            />
          </label>

          <label className="block sm:col-span-2">
            <span className="font-pixel-ui text-[11px] font-bold text-[#B57A4E] dark:text-[#D9A773]">
              DESCRIPTION
            </span>
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              rows={2}
              maxLength={300}
              className="mt-1 w-full rounded-lg border-2 border-[#2C241E] bg-[#FFFDF7] px-2.5 py-2 font-pixel-ui text-xs font-bold text-[#2C241E] outline-none focus:border-[#6BAF5D] dark:border-[#463B32] dark:bg-[#1B1917] dark:text-[#F5E6D3]"
            />
          </label>

          <label className="block">
            <span className="font-pixel-ui text-[11px] font-bold text-[#B57A4E] dark:text-[#D9A773]">
              SERVINGS
            </span>
            <input
              type="number"
              min={1}
              max={12}
              value={servings}
              onChange={(event) => setServings(event.target.value)}
              className="mt-1 w-full rounded-lg border-2 border-[#2C241E] bg-[#FFFDF7] px-2.5 py-2 font-pixel-ui text-xs font-bold text-[#2C241E] outline-none focus:border-[#6BAF5D] dark:border-[#463B32] dark:bg-[#1B1917] dark:text-[#F5E6D3]"
            />
          </label>

          <label className="block">
            <span className="font-pixel-ui text-[11px] font-bold text-[#B57A4E] dark:text-[#D9A773]">
              COOK TIME (MIN)
            </span>
            <input
              type="number"
              min={1}
              max={240}
              value={cookTime}
              onChange={(event) => setCookTime(event.target.value)}
              className="mt-1 w-full rounded-lg border-2 border-[#2C241E] bg-[#FFFDF7] px-2.5 py-2 font-pixel-ui text-xs font-bold text-[#2C241E] outline-none focus:border-[#6BAF5D] dark:border-[#463B32] dark:bg-[#1B1917] dark:text-[#F5E6D3]"
            />
          </label>
        </div>

        <div className="mt-6">
          <div className="flex items-center justify-between gap-2 border-b-2 border-[#2C241E]/15 pb-2 dark:border-[#F5E6D3]/15">
            <h3 className="font-pixel text-[11px] text-[#2C241E] dark:text-[#F5E6D3]">INGREDIENTS</h3>
            <button
              type="button"
              onClick={addIngredient}
              disabled={ingredients.length >= MAX_INGREDIENTS}
              className="pixel-btn bg-[#A7D8FF] px-2.5 py-1.5 font-pixel-ui text-[10px] font-bold text-[#2C241E] disabled:opacity-50"
            >
              <PixelSprite name="plus" size={12} />
              <span>ADD</span>
            </button>
          </div>

          <div className="mt-2 space-y-2">
            {ingredients.map((row, index) => (
              <div key={index} className="grid grid-cols-12 items-center gap-1.5">
                <input
                  type="text"
                  value={row.name}
                  onChange={(event) => updateIngredient(index, { name: event.target.value })}
                  placeholder="Ingredient"
                  aria-label={`Ingredient ${index + 1} name`}
                  maxLength={50}
                  className="col-span-6 rounded-lg border-2 border-[#2C241E] bg-[#FFFDF7] px-2 py-1.5 font-pixel-ui text-[11px] font-bold text-[#2C241E] outline-none focus:border-[#6BAF5D] dark:border-[#463B32] dark:bg-[#1B1917] dark:text-[#F5E6D3]"
                />
                <input
                  type="number"
                  min={0.1}
                  step="0.1"
                  value={row.qty}
                  onChange={(event) => updateIngredient(index, { qty: event.target.value })}
                  aria-label={`Ingredient ${index + 1} quantity`}
                  className="col-span-2 rounded-lg border-2 border-[#2C241E] bg-[#FFFDF7] px-1.5 py-1.5 font-pixel-ui text-[11px] font-bold text-[#2C241E] outline-none focus:border-[#6BAF5D] dark:border-[#463B32] dark:bg-[#1B1917] dark:text-[#F5E6D3]"
                />
                <input
                  type="text"
                  value={row.unit}
                  onChange={(event) => updateIngredient(index, { unit: event.target.value })}
                  aria-label={`Ingredient ${index + 1} unit`}
                  maxLength={12}
                  className="col-span-2 rounded-lg border-2 border-[#2C241E] bg-[#FFFDF7] px-1.5 py-1.5 font-pixel-ui text-[11px] font-bold text-[#2C241E] outline-none focus:border-[#6BAF5D] dark:border-[#463B32] dark:bg-[#1B1917] dark:text-[#F5E6D3]"
                />
                <button
                  type="button"
                  onClick={() => removeIngredient(index)}
                  aria-label={`Remove ingredient ${index + 1}`}
                  className="pixel-btn col-span-2 bg-[#F5E6D3] px-1.5 py-1.5 text-[#2C241E] dark:bg-[#2E2A25] dark:text-[#F5E6D3]"
                >
                  <PixelSprite name="trash" size={12} />
                </button>
              </div>
            ))}
            {!ingredients.length ? (
              <p className="font-pixel-ui text-[10px] font-bold text-[#8A6A4A] dark:text-[#B9A48C]">
                No ingredients yet. Tap ADD.
              </p>
            ) : null}
          </div>
        </div>

        <div className="mt-6">
          <div className="flex items-center justify-between gap-2 border-b-2 border-[#2C241E]/15 pb-2 dark:border-[#F5E6D3]/15">
            <h3 className="font-pixel text-[11px] text-[#2C241E] dark:text-[#F5E6D3]">STEPS</h3>
            <button
              type="button"
              onClick={addStep}
              disabled={steps.length >= MAX_STEPS}
              className="pixel-btn bg-[#A7D8FF] px-2.5 py-1.5 font-pixel-ui text-[10px] font-bold text-[#2C241E] disabled:opacity-50"
            >
              <PixelSprite name="plus" size={12} />
              <span>ADD</span>
            </button>
          </div>

          <div className="mt-2 space-y-2">
            {steps.map((row, index) => (
              <div key={index} className="flex items-start gap-2">
                <span className="pixel-box-sm mt-1 flex h-6 w-6 shrink-0 items-center justify-center bg-[#6BAF5D] font-pixel text-[9px] text-[#F9FAFB]">
                  {index + 1}
                </span>
                <textarea
                  value={row.text}
                  onChange={(event) => updateStep(index, { text: event.target.value })}
                  rows={2}
                  maxLength={400}
                  aria-label={`Step ${index + 1}`}
                  className="min-w-0 flex-1 rounded-lg border-2 border-[#2C241E] bg-[#FFFDF7] px-2 py-1.5 font-pixel-ui text-[11px] font-bold text-[#2C241E] outline-none focus:border-[#6BAF5D] dark:border-[#463B32] dark:bg-[#1B1917] dark:text-[#F5E6D3]"
                />
                <button
                  type="button"
                  onClick={() => removeStep(index)}
                  aria-label={`Remove step ${index + 1}`}
                  className="pixel-btn mt-1 bg-[#F5E6D3] px-1.5 py-1.5 text-[#2C241E] dark:bg-[#2E2A25] dark:text-[#F5E6D3]"
                >
                  <PixelSprite name="trash" size={12} />
                </button>
              </div>
            ))}
          </div>
        </div>

        {error ? (
          <p className="mt-4 pixel-box-sm bg-[#E4574F]/15 px-3 py-2 font-pixel-ui text-[11px] font-bold text-[#A62D27] dark:text-[#F0A7A2]">
            {error}
          </p>
        ) : null}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t-2 border-[#2C241E]/15 pt-4 dark:border-[#F5E6D3]/15">
          <div>
            {isCustomized ? (
              <button
                type="button"
                onClick={() => onReset?.(recipe.id)}
                className="pixel-btn bg-[#F5E6D3] px-3 py-2 font-pixel-ui text-[11px] font-bold text-[#2C241E] dark:bg-[#2E2A25] dark:text-[#F5E6D3]"
              >
                RESTORE ORIGINAL
              </button>
            ) : null}
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onClose}
              className="pixel-btn bg-[#F9FAFB] px-4 py-2.5 font-pixel-ui text-xs font-bold text-[#2C241E]"
            >
              CANCEL
            </button>
            <button
              type="submit"
              className="pixel-btn bg-[#6BAF5D] px-4 py-2.5 font-pixel-ui text-xs font-bold text-[#F9FAFB]"
            >
              <PixelSprite name="check" size={15} />
              <span>SAVE MY VERSION</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

export default RecipeEditModal;
