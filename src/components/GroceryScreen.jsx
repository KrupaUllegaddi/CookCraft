import React, { useState } from 'react';
import { PixelSprite } from './PixelSprite.jsx';
import { resolveIngredientMeta } from '../data/catalog.js';

export function GroceryScreen({
  groceryList,
  onAddGroceryItem,
  onToggleChecked,
  onRemoveItem,
  onClearChecked,
  onMoveCheckedToFridge,
}) {
  const [nameInput, setNameInput] = useState('');
  const [qtyInput, setQtyInput] = useState('1');
  const [unitInput, setUnitInput] = useState('pcs');

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = nameInput.trim();
    if (!trimmed) return;
    const meta = resolveIngredientMeta(trimmed);
    onAddGroceryItem({
      key: meta.key,
      name: trimmed,
      qty: Math.max(1, Number(qtyInput) || 1),
      unit: unitInput.trim() || meta.unit || 'pcs',
      sprite: meta.sprite,
      recipeTitle: 'Manual Add',
    });
    setNameInput('');
    setQtyInput('1');
  };

  const checkedCount = groceryList.filter((g) => g.checked).length;
  const uncheckedItems = groceryList.filter((g) => !g.checked);
  const whatsappText = [
    'CookCraft Grocery List:',
    ...(uncheckedItems.length ? uncheckedItems : groceryList).map(
      (g, i) => `${i + 1}. ${g.name} - ${g.qty} ${g.unit}`
    ),
  ].join('\n');

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(whatsappText)}`;

  return (
    <div className="space-y-6">
      <section className="pixel-box bg-[#F9FAFB] p-4 sm:p-6 dark:bg-[#24211E]">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <PixelSprite name="bag" size={22} />
            <h1 className="font-pixel text-xs sm:text-sm text-[#2C241E] dark:text-[#F5E6D3]">
              GROCERY LIST ({groceryList.length})
            </h1>
          </div>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`pixel-btn bg-[#6BAF5D] px-4 py-2 font-pixel-ui text-xs font-bold text-[#F9FAFB] ${
              groceryList.length === 0 ? 'pointer-events-none opacity-55' : ''
            }`}
          >
            <PixelSprite name="whatsapp" size={17} />
            <span>SHARE ON WHATSAPP</span>
          </a>
        </div>

        {/* Manual Quick Add */}
        <form
          onSubmit={handleSubmit}
          className="mt-5 grid grid-cols-1 gap-2.5 rounded-xl border-2 border-[#2C241E] bg-[#F5E6D3] p-3 sm:grid-cols-6 dark:border-[#463B32] dark:bg-[#1E1C19]"
        >
          <input
            type="text"
            required
            placeholder="Add missing item (e.g. Paneer, Bell Pepper)..."
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            className="rounded-lg border-2 border-[#2C241E] bg-[#F9FAFB] px-3 py-2 text-sm text-[#2C241E] sm:col-span-3 dark:border-[#463B32] dark:bg-[#181715] dark:text-[#F5E6D3]"
          />
          <input
            type="number"
            min="1"
            step="any"
            value={qtyInput}
            onChange={(e) => setQtyInput(e.target.value)}
            className="rounded-lg border-2 border-[#2C241E] bg-[#F9FAFB] px-3 py-2 text-sm text-[#2C241E] sm:col-span-1 dark:border-[#463B32] dark:bg-[#181715] dark:text-[#F5E6D3]"
          />
          <input
            type="text"
            value={unitInput}
            onChange={(e) => setUnitInput(e.target.value)}
            placeholder="unit"
            className="rounded-lg border-2 border-[#2C241E] bg-[#F9FAFB] px-3 py-2 text-sm text-[#2C241E] sm:col-span-1 dark:border-[#463B32] dark:bg-[#181715] dark:text-[#F5E6D3]"
          />
          <button
            type="submit"
            className="pixel-btn bg-[#B57A4E] px-4 py-2 font-pixel-ui text-xs font-bold text-[#F9FAFB] sm:col-span-1"
          >
            <PixelSprite name="plus" size={14} />
            <span>ADD</span>
          </button>
        </form>
      </section>

      {/* Grocery Items List */}
      <section className="pixel-box bg-[#F9FAFB] p-4 sm:p-5 dark:bg-[#24211E]">
        {groceryList.length === 0 ? (
          <div className="pixel-slot bg-[#F5E6D3] p-6 text-center dark:bg-[#1D1B18]">
            <PixelSprite name="bag" size={32} />
            <p className="mt-2 font-pixel text-[10px] text-[#2C241E] dark:text-[#F5E6D3]">
              LIST EMPTY
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-pixel-ui text-xs font-bold text-[#B57A4E] dark:text-[#D9A773]">
                {checkedCount} OF {groceryList.length} BOUGHT
              </span>
              <div className="flex flex-wrap gap-2">
                {checkedCount > 0 ? (
                  <>
                    <button
                      type="button"
                      onClick={onMoveCheckedToFridge}
                      className="pixel-btn bg-[#6BAF5D] px-3.5 py-1.5 font-pixel-ui text-xs font-bold text-[#F9FAFB]"
                    >
                      <PixelSprite name="fridge" size={15} />
                      <span>STOCK BOUGHT TO FRIDGE ({checkedCount})</span>
                    </button>
                    <button
                      type="button"
                      onClick={onClearChecked}
                      className="pixel-btn bg-[#F5E6D3] px-3 py-1.5 font-pixel-ui text-xs font-bold text-[#2C241E]"
                    >
                      CLEAR BOUGHT
                    </button>
                  </>
                ) : null}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
              {groceryList.map((item) => (
                <div
                  key={item.id}
                  className={`pixel-box-sm flex items-center justify-between gap-3 p-3 transition-colors ${
                    item.checked
                      ? 'bg-[#6BAF5D]/15 opacity-75'
                      : 'bg-[#F5E6D3] dark:bg-[#2E2A25]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onToggleChecked(item.id)}
                    className="flex flex-1 items-center gap-3 text-left cursor-pointer"
                  >
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded border-2 border-[#2C241E] ${
                        item.checked ? 'bg-[#6BAF5D]' : 'bg-[#F9FAFB]'
                      }`}
                    >
                      {item.checked ? <PixelSprite name="check" size={14} /> : null}
                    </span>
                    <PixelSprite name={item.sprite} size={26} />
                    <div>
                      <div
                        className={`font-pixel-ui text-sm font-bold text-[#2C241E] dark:text-[#F5E6D3] ${
                          item.checked ? 'line-through' : ''
                        }`}
                      >
                        {item.name} ({item.qty} {item.unit})
                      </div>
                      {item.recipeTitle ? (
                        <div className="font-pixel-ui text-[10px] text-[#B57A4E] dark:text-[#D9A773]">
                          For: {item.recipeTitle}
                        </div>
                      ) : null}
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onRemoveItem(item.id)}
                    aria-label={`Remove ${item.name}`}
                    className="rounded border-2 border-[#2C241E] bg-[#F9FAFB] p-1.5 hover:bg-[#E4574F] cursor-pointer"
                  >
                    <PixelSprite name="trash" size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

export default GroceryScreen;
