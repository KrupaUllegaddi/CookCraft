// Shared Gemini caller for /api/chef-chat and /api/scan.
//
// Google retires model IDs for newly issued keys (gemini-2.5-flash now returns
// 404 "no longer available to new users") and the full-fat flash models return
// 503 during demand spikes, so a single hard-coded model makes the whole
// feature look offline. We walk a short list of current models instead.

export const DEFAULT_GEMINI_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemini-3-flash-preview',
  'gemini-flash-latest',
  'gemini-2.5-flash',
];

// 404 -> model retired/unknown for this key; 429/5xx -> transient.
// Anything else (400 bad key/payload, 403) will not be fixed by another model.
const TRY_NEXT_STATUS = new Set([404, 429, 500, 502, 503, 504]);

export function geminiModelList(envObj = process.env) {
  const override = String(envObj?.GEMINI_MODEL || '').trim();
  const list = override ? [override, ...DEFAULT_GEMINI_MODELS] : DEFAULT_GEMINI_MODELS;
  return [...new Set(list.filter(Boolean))];
}

/**
 * POST a generateContent body to the first model that answers.
 * Returns { ok, model, status, data? }.
 */
export async function callGemini({
  apiKey,
  body,
  envObj = process.env,
  timeoutMs = 20 * 1000,
  models,
}) {
  const list = models && models.length ? models : geminiModelList(envObj);
  const deadline = Date.now() + timeoutMs;
  let lastStatus = 0;
  let lastModel = '';

  for (const model of list) {
    const remaining = deadline - Date.now();
    if (remaining < 1500) break;

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    let response;
    try {
      response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(Math.min(remaining - 500, 15000)),
        body: JSON.stringify(body),
      });
    } catch {
      lastStatus = 0; // network/timeout: worth trying the next model
      lastModel = model;
      continue;
    }

    if (response.ok) {
      const data = await response.json().catch(() => null);
      if (data) return { ok: true, model, status: response.status, data };
    }

    lastStatus = response.status;
    lastModel = model;
    if (!TRY_NEXT_STATUS.has(response.status)) break;
  }

  return { ok: false, model: lastModel, status: lastStatus };
}
