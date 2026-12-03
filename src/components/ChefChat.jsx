import React, { useEffect, useRef, useState } from 'react';
import { PixelSprite } from './PixelSprite.jsx';
import { BlockyChefSvg } from './ChefMascot.jsx';
import { askChef, chefGreeting, DEFAULT_FOLLOW_UPS } from '../lib/chefChat.js';

const STORAGE_KEY = 'cookcraft_chefChat_v1';
const MAX_STORED = 20;

function loadMessages(recipes) {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (!Array.isArray(parsed)) return [];
    const byId = new Map((recipes || []).map((recipe) => [recipe.id, recipe]));
    return parsed
      .filter((message) => message && typeof message.text === 'string')
      .slice(-MAX_STORED)
      .map((message, index) => ({
        id: message.id || `m-${index}`,
        role: message.role === 'chef' ? 'chef' : 'user',
        text: String(message.text).slice(0, 420),
        recipes: Array.isArray(message.recipeIds)
          ? message.recipeIds.map((id) => byId.get(id)).filter(Boolean)
          : [],
        followUps: Array.isArray(message.followUps) ? message.followUps.slice(0, 3) : [],
      }));
  } catch {
    return [];
  }
}

export function ChefChat({
  isOpen,
  onClose,
  fridge = [],
  gear = [],
  recipes = [],
  displayName = '',
  onOpenRecipe,
}) {
  const [messages, setMessages] = useState(() => loadMessages(recipes));
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const scrollRef = useRef(null);
  const inputRef = useRef(null);

  // Seed a greeting the first time the sheet is opened.
  useEffect(() => {
    if (!isOpen) return;
    setMessages((prev) => {
      if (prev.length) return prev;
      return [
        {
          id: 'greeting',
          role: 'chef',
          text: chefGreeting({ fridge, recipes, gear, displayName }),
          recipes: [],
          followUps: DEFAULT_FOLLOW_UPS,
        },
      ];
    });
  }, [isOpen, fridge, recipes, gear, displayName]);

  useEffect(() => {
    if (!isOpen) return;
    const timer = setTimeout(() => inputRef.current?.focus(), 120);
    return () => clearTimeout(timer);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape' && !busy) onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, busy, onClose]);

  useEffect(() => {
    try {
      const slim = messages.slice(-MAX_STORED).map((message) => ({
        id: message.id,
        role: message.role,
        text: message.text,
        recipeIds: (message.recipes || []).map((recipe) => recipe.id),
        followUps: message.followUps || [],
      }));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(slim));
    } catch {
      // Chat history is a convenience; ignore quota/private-mode failures.
    }
  }, [messages]);

  useEffect(() => {
    if (!isOpen) return;
    const node = scrollRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [isOpen, messages, busy]);

  if (!isOpen) return null;

  const send = async (raw) => {
    const text = String(raw ?? input).trim();
    if (!text || busy) return;

    const userMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: text.slice(0, 400),
      recipes: [],
      followUps: [],
    };
    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    setInput('');
    setBusy(true);

    try {
      const result = await askChef({
        message: text,
        history: nextMessages,
        fridge,
        gear,
        recipes,
      });
      setMessages((prev) => [
        ...prev,
        {
          id: `c-${Date.now()}`,
          role: 'chef',
          text: result.reply,
          recipes: result.recipes || [],
          followUps: result.followUps || DEFAULT_FOLLOW_UPS,
        },
      ]);
      setNote(result.note || '');
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `c-${Date.now()}`,
          role: 'chef',
          text: 'Something jammed in the kitchen. Try that again?',
          recipes: [],
          followUps: DEFAULT_FOLLOW_UPS,
        },
      ]);
    } finally {
      setBusy(false);
    }
  };

  const lastChef = [...messages].reverse().find((message) => message.role === 'chef');
  const chips = lastChef?.followUps?.length ? lastChef.followUps : DEFAULT_FOLLOW_UPS;

  const resetChat = () => {
    setMessages([]);
    setNote('');
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  return (
    <>
      <div
        className="fixed inset-0 z-[54] bg-black/40 sm:bg-black/15"
        onClick={() => !busy && onClose?.()}
        aria-hidden="true"
      />

      <section
        role="dialog"
        aria-modal="true"
        aria-label="Chef chat"
        className="pixel-box fixed inset-x-2 bottom-2 z-[55] flex max-h-[82vh] flex-col bg-[#F9FAFB] dark:bg-[#24211E] sm:inset-x-auto sm:bottom-4 sm:right-4 sm:w-[400px]"
      >
        <header className="flex items-center gap-2 border-b-2 border-[#2C241E]/15 px-3 py-2 dark:border-[#F5E6D3]/15">
          <div className="pixel-box-sm flex h-9 w-9 shrink-0 items-center justify-center bg-[#6BAF5D]">
            <BlockyChefSvg isAlert={false} size={28} />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="font-pixel text-[10px] text-[#2C241E] dark:text-[#F5E6D3]">CHEF</h2>
            <p className="mt-0.5 flex items-center gap-1 font-pixel-ui text-[9px] font-bold text-[#8A6A4A] dark:text-[#B9A48C]">
              <span
                className={`inline-block h-1.5 w-1.5 rounded-full ${
                  note ? 'bg-[#F5C443]' : 'bg-[#6BAF5D]'
                }`}
                aria-hidden="true"
              />
              {note ? 'OFFLINE CHEF' : 'FRIDGE-AWARE CHEF'}
            </p>
          </div>
          <button
            type="button"
            onClick={resetChat}
            aria-label="Clear chat"
            title="Clear chat"
            className="pixel-btn bg-[#F5E6D3] px-2 py-1 text-[#2C241E] dark:bg-[#2E2A25] dark:text-[#F5E6D3]"
          >
            <PixelSprite name="trash" size={13} />
          </button>
          <button
            type="button"
            onClick={() => !busy && onClose?.()}
            aria-label="Close chef chat"
            className="pixel-btn bg-[#F5E6D3] px-2 py-1 text-[#2C241E] dark:bg-[#2E2A25] dark:text-[#F5E6D3]"
          >
            <PixelSprite name="close" size={13} />
          </button>
        </header>

        <div
          ref={scrollRef}
          className="min-h-0 flex-1 space-y-3 overflow-y-auto px-3 py-3"
          aria-live="polite"
        >
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${message.role === 'chef' ? 'justify-start' : 'justify-end'}`}
            >
              <div className="max-w-[85%] space-y-2">
                <div
                  className={`rounded-lg border-2 px-2.5 py-2 font-pixel-ui text-[11px] font-bold leading-relaxed ${
                    message.role === 'chef'
                      ? 'border-[#2C241E] bg-[#F5E6D3] text-[#2C241E] dark:border-[#463B32] dark:bg-[#2E2A25] dark:text-[#F5E6D3]'
                      : 'border-[#3E7A34] bg-[#6BAF5D] text-[#F9FAFB]'
                  }`}
                >
                  {message.text}
                </div>

                {message.recipes?.length ? (
                  <div className="space-y-1.5">
                    {message.recipes.map((recipe) => (
                      <button
                        key={recipe.id}
                        type="button"
                        onClick={() => onOpenRecipe?.(recipe)}
                        className="pixel-box-sm flex w-full items-center gap-2 bg-[#FFFDF7] px-2 py-1.5 text-left transition-transform hover:-translate-y-0.5 dark:bg-[#1B1917]"
                      >
                        <PixelSprite name={recipe.iconSprite || 'dish'} size={18} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-pixel-ui text-[10px] font-bold text-[#2C241E] dark:text-[#F5E6D3]">
                            {recipe.title}
                          </span>
                          <span className="block font-pixel-ui text-[9px] font-bold text-[#8A6A4A] dark:text-[#B9A48C]">
                            {recipe.cookTimeLabel || `${recipe.cookTimeMinutes} min`} ·{' '}
                            {recipe.category}
                          </span>
                        </span>
                        <PixelSprite name="arrow-right" size={12} />
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            </div>
          ))}

          {busy ? (
            <div className="flex justify-start">
              <div className="animate-pulse rounded-lg border-2 border-[#2C241E] bg-[#F5E6D3] px-2.5 py-2 font-pixel-ui text-[10px] font-bold text-[#8A6A4A] dark:border-[#463B32] dark:bg-[#2E2A25] dark:text-[#B9A48C]">
                CHEF IS THINKING…
              </div>
            </div>
          ) : null}
        </div>

        {!busy && chips.length ? (
          <div className="flex flex-wrap gap-1.5 border-t-2 border-dashed border-[#2C241E]/10 px-3 py-2 dark:border-[#F5E6D3]/10">
            {chips.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => send(chip)}
                className="rounded-full border-2 border-[#2C241E] bg-[#FFFDF7] px-2 py-1 font-pixel-ui text-[9px] font-bold text-[#2C241E] transition-transform hover:-translate-y-0.5 dark:border-[#463B32] dark:bg-[#2E2A25] dark:text-[#F5E6D3]"
              >
                {chip}
              </button>
            ))}
          </div>
        ) : null}

        <form
          onSubmit={(event) => {
            event.preventDefault();
            send();
          }}
          className="border-t-2 border-[#2C241E]/15 p-2.5 dark:border-[#F5E6D3]/15"
        >
          <div className="flex items-center gap-1.5">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              maxLength={400}
              placeholder="Ask about your fridge or cooking…"
              aria-label="Message the chef"
              className="min-w-0 flex-1 rounded-lg border-2 border-[#2C241E] bg-[#FFFDF7] px-2.5 py-2 font-pixel-ui text-[11px] font-bold text-[#2C241E] placeholder-[#8A7A66] outline-none focus:border-[#6BAF5D] dark:border-[#463B32] dark:bg-[#1B1917] dark:text-[#F5E6D3] dark:placeholder-[#8C8073]"
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              aria-label="Send message"
              className="pixel-btn shrink-0 bg-[#6BAF5D] px-3 py-2 text-[#F9FAFB] disabled:opacity-50"
            >
              <PixelSprite name="arrow-right" size={14} />
            </button>
          </div>
          {note ? (
            <p className="mt-1.5 font-pixel-ui text-[9px] font-bold text-[#8A6A4A] dark:text-[#B9A48C]">
              {note}
            </p>
          ) : null}
        </form>
      </section>
    </>
  );
}

export default ChefChat;
