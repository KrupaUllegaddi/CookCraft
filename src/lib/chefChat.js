// Chef chat client. Live replies come from /api/chef-chat (Gemini, server-side key).
// Everything degrades to a deterministic local chef so offline/guest mode still works.
import { getFirebaseIdToken, isFirebaseConfigured } from './firebase.js';
import { getExpiringItems, isRecipeCompatibleWithGear, matchRecipeWithFridge } from '../utils/matching.js';

const CANDIDATE_LIMIT = 18;
const HISTORY_TURNS = 6;
const REQUEST_TIMEOUT_MS = 25 * 1000;

const DEFAULT_FOLLOW_UPS = [
  'What can I cook now?',
  'Rescue my expiring food',
  'How do I store leftovers?',
];

function chefEndpoint() {
  const base = String(import.meta.env?.VITE_API_BASE_URL || '')
    .trim()
    .replace(/\/+$/, '');
  return base ? `${base}/api/chef-chat` : '/api/chef-chat';
}

function byReadiness(a, b) {
  return (
    Number(b.isReady) - Number(a.isReady) ||
    b.matchPct - a.matchPct ||
    a.recipe.cookTimeMinutes - b.recipe.cookTimeMinutes
  );
}

function toCandidate(match) {
  return {
    id: match.recipe.id,
    title: match.recipe.title,
    category: match.recipe.category,
    minutes: match.recipe.cookTimeMinutes,
    ready: match.isReady,
    usesExpiring: match.usesExpiring,
    missing: match.missingItems.map((item) => item.name).slice(0, 3),
  };
}

/**
 * Shortlist for the model: best-match dishes, quickest dishes and rescue dishes.
 * Sending a shortlist (instead of all 86) keeps the prompt small and prevents
 * the model from wandering outside the catalog.
 */
export function buildChefCandidates({ recipes = [], fridge = [], gear = [] }) {
  const matched = recipes
    .map((recipe) => matchRecipeWithFridge(recipe, fridge))
    .filter((match) => isRecipeCompatibleWithGear(match.recipe, gear));

  const picked = [];
  const seen = new Set();
  const add = (list) => {
    for (const match of list) {
      const id = match.recipe.id;
      if (seen.has(id)) continue;
      seen.add(id);
      picked.push(match);
    }
  };

  add([...matched].sort(byReadiness).slice(0, 10));
  add([...matched].sort((a, b) => a.recipe.cookTimeMinutes - b.recipe.cookTimeMinutes).slice(0, 8));
  add([...matched].filter((match) => match.usesExpiring).slice(0, 6));

  return picked.slice(0, CANDIDATE_LIMIT).map(toCandidate);
}

function titlesOf(matches, count = 2) {
  return matches
    .slice(0, count)
    .map((match) => match.recipe.title)
    .join(' and ');
}

function matchPool({ recipes, fridge, gear }) {
  return recipes
    .map((recipe) => matchRecipeWithFridge(recipe, fridge))
    .filter((match) => isRecipeCompatibleWithGear(match.recipe, gear));
}

function escapeRegExp(value = '') {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Ingredient keys the user names in their message ("I have eggs and bread").
function mentionedIngredientKeys(text, recipes = []) {
  const found = new Set();
  for (const recipe of recipes) {
    for (const ing of recipe.ingredients || []) {
      const key = String(ing.key || '').toLowerCase();
      const name = String(ing.name || '').toLowerCase();
      const words = new Set([key.replace(/-/g, ' '), name]);
      for (const word of words) {
        if (!word || word.length < 3) continue;
        if (new RegExp(`\\b${escapeRegExp(word)}s?\\b`, 'i').test(text)) {
          found.add(ing.key);
        }
      }
    }
  }
  return found;
}

/** Rule-based chef used offline, for guests, or when the endpoint fails. */
export function localChefReply({ message = '', fridge = [], gear = [], recipes = [] }) {
  const text = String(message || '').toLowerCase();
  const matched = matchPool({ recipes, fridge, gear });
  const ready = [...matched].filter((match) => match.isReady).sort(byReadiness);
  const expiring = getExpiringItems(fridge, 48);
  const trimmed = text.trim();
  const fridgeNames = (Array.isArray(fridge) ? fridge : [])
    .map((item) => item?.name)
    .filter(Boolean)
    .slice(0, 3);
  const fridgeHint = expiring.length
    ? ` Use ${expiring[0].name} soon.`
    : fridgeNames.length
      ? ` I can see ${fridgeNames.join(', ')} in your fridge.`
      : '';
  const minutesMatch = text.match(/(\d{1,2})\s*(?:min|minute)/);
  const wantsRescue = /rescue|spoil|expir|waste|use up/.test(text);
  const wantsShopping = /missing|need|buy|shop|short of/.test(text);

  // General chat gestures work even when the live endpoint is unavailable.
  if (/^(hi|hello|hey|yo|namaste|good (morning|afternoon|evening))\b/.test(trimmed)) {
    return {
      reply: `Hi! Ask me what to cook, or any kitchen question.${fridgeHint}`,
      recipeIds: [],
      followUps: DEFAULT_FOLLOW_UPS,
      mode: 'local',
    };
  }

  if (/\b(thanks|thank you|thx)\b/.test(trimmed)) {
    return {
      reply: 'Anytime. Tell me what you are cooking next and I will help.',
      recipeIds: [],
      followUps: DEFAULT_FOLLOW_UPS,
      mode: 'local',
    };
  }

  if (/substitut|instead of|replace|swap/.test(trimmed)) {
    return {
      reply:
        'Common swaps: curd for yogurt, butter for ghee, lemon for tamarind, and milk plus a little lemon for buttermilk. Tell me the dish and I will adapt it.',
      recipeIds: [],
      followUps: DEFAULT_FOLLOW_UPS,
      mode: 'local',
    };
  }

  if (/store|storage|keep fresh|fridge life|leftover|reheat|freeze/.test(trimmed)) {
    return {
      reply:
        'Cool cooked food within 2 hours, refrigerate it in a sealed box for up to 3-4 days, and reheat once until steaming hot.',
      recipeIds: [],
      followUps: DEFAULT_FOLLOW_UPS,
      mode: 'local',
    };
  }

  const isGeneralQuestion =
    /\b(how (do|to)|why|what is|difference between|technique|boil|steam|fry|bake|season|meal prep)\b/.test(
      trimmed
    ) && !/what can i (make|cook)|recipe|dish/.test(trimmed);

  if (isGeneralQuestion) {
    return {
      reply: `I can help with technique, swaps and storage. Tell me the dish or ingredient and I will walk you through it.${fridgeHint}`,
      recipeIds: [],
      followUps: DEFAULT_FOLLOW_UPS,
      mode: 'local',
    };
  }

  if (wantsRescue && expiring.length) {
    const rescue = matched
      .filter((match) => match.usesExpiring)
      .sort(byReadiness)
      .slice(0, 3);
    const names = expiring.map((item) => item.name).slice(0, 2).join(' and ');
    return {
      reply: rescue.length
        ? `Use ${names} first — ${titlesOf(rescue)} gets you there.`
        : `Use ${names} first: a quick stir-fry or omelette clears them tonight.`,
      recipeIds: rescue.map((match) => match.recipe.id),
      followUps: DEFAULT_FOLLOW_UPS,
      mode: 'local',
    };
  }

  if (minutesMatch) {
    const limit = Number(minutesMatch[1]);
    const quick = [...matched]
      .filter((match) => match.recipe.cookTimeMinutes <= limit)
      .sort(byReadiness)
      .slice(0, 3);
    if (quick.length) {
      const allReady = quick.every((match) => match.isReady);
      return {
        reply: `Under ${limit} min: ${titlesOf(quick)}.${allReady ? ' All ready now.' : ''}`,
        recipeIds: quick.map((match) => match.recipe.id),
        followUps: DEFAULT_FOLLOW_UPS,
        mode: 'local',
      };
    }
    const closest = [...matched].sort(
      (a, b) => a.recipe.cookTimeMinutes - b.recipe.cookTimeMinutes
    )[0];
    return {
      reply: closest
        ? `Nothing under ${limit} min. Closest is ${closest.recipe.title} at ${closest.recipe.cookTimeMinutes} min.`
        : `Nothing under ${limit} min in your gear list.`,
      recipeIds: closest ? [closest.recipe.id] : [],
      followUps: DEFAULT_FOLLOW_UPS,
      mode: 'local',
    };
  }

  const hasFridge = Array.isArray(fridge) && fridge.length > 0;

  // A recipe can still be suggested without a fridge list. Never block on it.
  if (!hasFridge) {
    const mentioned = mentionedIngredientKeys(text, recipes);
    const wantsSweet = /sweet|dessert|drink|chai|coffee|tea|juice|shake/.test(text);
    const scoreMentions = (match) =>
      match.recipe.ingredients.filter((ing) => mentioned.has(ing.key)).length;

    let shortlist = [];
    if (mentioned.size) {
      shortlist = [...matched]
        .filter((match) => scoreMentions(match) > 0)
        .sort(
          (a, b) =>
            scoreMentions(b) - scoreMentions(a) ||
            a.recipe.cookTimeMinutes - b.recipe.cookTimeMinutes
        )
        .slice(0, 2);
    }
    if (!shortlist.length) {
      shortlist = matched.filter(
        (match) => wantsSweet || match.recipe.category !== 'Sweet & Drinks'
      );
      if (!shortlist.length) shortlist = [...matched];
      shortlist = shortlist
        .sort((a, b) => a.recipe.cookTimeMinutes - b.recipe.cookTimeMinutes)
        .slice(0, 2);
    }

    return {
      reply: shortlist.length
        ? mentioned.size
          ? `With that, try ${titlesOf(shortlist)}.`
          : `Good picks: ${titlesOf(shortlist)}. Tell me what's on hand and I'll tailor it.`
        : 'Tell me what you have on hand and I will pick a dish for you.',
      recipeIds: shortlist.map((match) => match.recipe.id),
      followUps: DEFAULT_FOLLOW_UPS,
      mode: 'local',
    };
  }

  if (wantsShopping) {
    const near = [...matched]
      .filter((match) => !match.isReady)
      .sort((a, b) => a.missingItems.length - b.missingItems.length)
      .slice(0, 2);
    if (near.length) {
      const needs = [...new Set(near.flatMap((match) => match.missingItems.map((i) => i.name)))];
      return {
        reply: `Closest dishes are ${titlesOf(near)}. You still need ${needs.slice(0, 4).join(', ')}.`,
        recipeIds: near.map((match) => match.recipe.id),
        followUps: DEFAULT_FOLLOW_UPS,
        mode: 'local',
      };
    }
  }

  if (ready.length) {
    return {
      reply: `${ready.length} dish${ready.length === 1 ? '' : 'es'} ready now. Start with ${titlesOf(
        ready,
        2
      )}.`,
      recipeIds: ready.slice(0, 3).map((match) => match.recipe.id),
      followUps: DEFAULT_FOLLOW_UPS,
      mode: 'local',
    };
  }

  if (expiring.length) {
    const rescue = [...matched].sort(byReadiness)[0];
    return {
      reply: `Nothing is fully ready. Rescue ${expiring[0].name} with ${
        rescue ? rescue.recipe.title : 'a quick stir-fry'
      }.`,
      recipeIds: rescue ? [rescue.recipe.id] : [],
      followUps: DEFAULT_FOLLOW_UPS,
      mode: 'local',
    };
  }

  const easiest = [...matched].sort(byReadiness)[0];
  return {
    reply: easiest
      ? `Closest win: ${easiest.recipe.title} — add ${easiest.missingItems
          .map((item) => item.name)
          .slice(0, 3)
          .join(', ')} if you want it.`
      : 'Tell me what you have on hand and I will plan dinner.',
    recipeIds: easiest ? [easiest.recipe.id] : [],
    followUps: DEFAULT_FOLLOW_UPS,
    mode: 'local',
  };
}

export function chefGreeting({ fridge = [], recipes = [], gear = [], displayName = '' }) {
  const name = String(displayName || '').trim().split(/\s+/)[0];
  const hi = name && name !== 'You' ? `Hi ${name}!` : 'Hi!';
  const ready = matchPool({ recipes, fridge, gear }).filter((match) => match.isReady).length;

  if (ready > 0) {
    return `${hi} ${ready} dish${ready === 1 ? ' is' : 'es are'} ready with what's in your fridge.`;
  }
  const expiring = getExpiringItems(fridge, 48);
  if (expiring.length) {
    return `${hi} ${expiring[0].name} expires soon. Want me to find a rescue dish?`;
  }
  if (!Array.isArray(fridge) || fridge.length === 0) {
    return `${hi} What are you in the mood for? I can pick a dish without a fridge list.`;
  }
  return `${hi} Tell me your time and mood, and I'll pick something that fits.`;
}

function toHistory(messages = []) {
  return messages
    .filter((message) => message?.text)
    .slice(-HISTORY_TURNS)
    .map((message) => ({
      role: message.role === 'chef' ? 'chef' : 'user',
      text: String(message.text).slice(0, 300),
    }));
}

function toFridgePayload(fridge = []) {
  return fridge.slice(0, 60).map((item) => ({
    key: item.key,
    name: item.name,
    qty: Number(item.qty) || 0,
    unit: item.unit,
    daysLeft: Math.max(0, Math.ceil((Number(item.expiryHours) || 24) / 24)),
  }));
}

function attachRecipes(ids, recipes) {
  const byId = new Map(recipes.map((recipe) => [recipe.id, recipe]));
  return (Array.isArray(ids) ? ids : []).map((id) => byId.get(String(id))).filter(Boolean).slice(0, 3);
}

/**
 * Ask the chef. Always resolves: falls back to the local chef on any failure.
 * Returns { reply, recipes, followUps, mode: 'live'|'local', note? }.
 */
export async function askChef({
  message,
  history = [],
  fridge = [],
  gear = [],
  recipes = [],
}) {
  const fallback = () => {
    const local = localChefReply({ message, fridge, gear, recipes });
    return {
      reply: local.reply,
      recipes: attachRecipes(local.recipeIds, recipes),
      followUps: local.followUps,
      mode: 'local',
      note: 'Offline chef — basic answers from your fridge.',
    };
  };

  if (!isFirebaseConfigured()) return fallback();

  let idToken = null;
  try {
    idToken = await getFirebaseIdToken();
  } catch {
    idToken = null;
  }
  if (!idToken) return fallback();

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const res = await fetch(chefEndpoint(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      signal: controller.signal,
      body: JSON.stringify({
        message: String(message || '').slice(0, 400),
        history: toHistory(history),
        fridge: toFridgePayload(fridge),
        gear,
        candidates: buildChefCandidates({ recipes, fridge, gear }),
      }),
    });

    const data = await res.json().catch(() => ({}));

    if (res.status === 429) {
      const local = fallback();
      return {
        ...local,
        reply: data?.message || local.reply,
        note: 'Hourly chat limit reached — here is the offline chef.',
      };
    }

    if (!res.ok || !data?.ok || !data?.reply) {
      const local = fallback();
      if (res.status >= 500) {
        return {
          ...local,
          note: 'Chef service is busy right now — using the offline chef.',
        };
      }
      return local;
    }

    // Safety net: a fridge is optional. If the model still refuses because the
    // fridge list is short, swap in the local chef, which always suggests a dish.
    // Never override a grounded recommendation or a general kitchen answer.
    const liveReply = String(data.reply).slice(0, 420);
    const hasRecipeIds = Array.isArray(data.recipeIds) && data.recipeIds.length > 0;
    if (
      !hasRecipeIds &&
      /(fridge is (currently )?empty|add (some )?ingredients|fridge first|nothing in your fridge)/i.test(
        liveReply
      )
    ) {
      const local = localChefReply({ message, fridge, gear, recipes });
      return {
        reply: local.reply,
        recipes: attachRecipes(local.recipeIds, recipes),
        followUps: local.followUps,
        mode: 'live',
        note: '',
      };
    }

    return {
      reply: liveReply,
      recipes: attachRecipes(data.recipeIds, recipes),
      followUps: Array.isArray(data.followUps) && data.followUps.length
        ? data.followUps.slice(0, 3)
        : DEFAULT_FOLLOW_UPS,
      mode: 'live',
      note: '',
    };
  } catch {
    return fallback();
  } finally {
    clearTimeout(timer);
  }
}

export { DEFAULT_FOLLOW_UPS };
