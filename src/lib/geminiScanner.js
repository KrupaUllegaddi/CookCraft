// Client scanner: always POSTs to /api/scan (server holds GEMINI_API_KEY; never bundled client-side).
import { CATEGORIES, resolveIngredientMeta } from '../data/catalog.js';
import { getFirebaseIdToken } from './firebase.js';

const VALID_CATEGORIES = new Set(CATEGORIES);
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_BASE64_CHARS = 4 * 1024 * 1024;

function normalizeScannedItems(rawItems = []) {
  return rawItems
    .filter((item) => item && item.name)
    .map((item) => {
      const name = String(item.name).trim();
      const meta = resolveIngredientMeta(name);
      const quantity = Math.max(1, Number(item.quantity ?? item.qty) || 1);
      const unit = String(item.unit || meta.unit || 'pcs').trim();
      const category = VALID_CATEGORIES.has(item.category) ? item.category : meta.category;
      const estimatedDaysToExpire = Math.max(
        1,
        Math.min(90, Math.round(Number(item.estimatedDaysToExpire ?? item.expiryDays) || 5))
      );

      return {
        key: meta.key,
        name,
        quantity,
        qty: quantity,
        unit,
        category,
        estimatedDaysToExpire,
        expiryDays: estimatedDaysToExpire,
        sprite: meta.sprite,
      };
    });
}

function getScanEndpoint() {
  const base = String(import.meta.env?.VITE_API_BASE_URL || '')
    .trim()
    .replace(/\/+$/, '');
  return base ? `${base}/api/scan` : '/api/scan';
}

export async function scanIngredientsWithGemini({ imageBase64, mimeType = 'image/jpeg' }) {
  if (!imageBase64) {
    return {
      ok: false,
      errorCode: 'NO_IMAGE',
      message: 'Please capture or upload a photo of your fridge or receipt first.',
      items: [],
    };
  }

  let normalizedMime = String(mimeType || 'image/jpeg').trim().toLowerCase();
  if (normalizedMime === 'image/jpg') normalizedMime = 'image/jpeg';

  if (!ALLOWED_MIME_TYPES.has(normalizedMime)) {
    return {
      ok: false,
      errorCode: 'UNSUPPORTED_MEDIA_TYPE',
      message: 'Please select a JPEG, PNG, or WebP photo.',
      items: [],
    };
  }

  const cleanBase64 = String(imageBase64).replace(/^data:[^;]+;base64,/, '');
  if (cleanBase64.length > MAX_BASE64_CHARS) {
    return {
      ok: false,
      errorCode: 'PAYLOAD_TOO_LARGE',
      message: 'Photo exceeds the 4MB upload limit. Choose a smaller image.',
      items: [],
    };
  }

  try {
    let idToken = await getFirebaseIdToken();
    const postScan = (token) => {
      const headers = { 'Content-Type': 'application/json' };
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
      return fetch(getScanEndpoint(), {
        method: 'POST',
        headers,
        body: JSON.stringify({ imageBase64: cleanBase64, mimeType: normalizedMime }),
      });
    };

    let res = await postScan(idToken);

    // A cached/expired token can come back 401 — force one refresh, then retry.
    if (res.status === 401) {
      const freshToken = await getFirebaseIdToken(true);
      if (freshToken && freshToken !== idToken) {
        idToken = freshToken;
        res = await postScan(freshToken);
      }
    }

    const data = await res.json().catch(() => ({}));

    if (res.status === 401) {
      return {
        ok: false,
        errorCode: 'UNAUTHORIZED',
        message:
          data?.message || 'Scanning could not authenticate. Sign in from the account menu and try again.',
        items: [],
      };
    }

    if (res.status === 413) {
      return {
        ok: false,
        errorCode: 'PAYLOAD_TOO_LARGE',
        message: data?.message || 'Image exceeds the 4MB limit.',
        items: [],
      };
    }

    if (res.status === 429) {
      return {
        ok: false,
        errorCode: 'RATE_LIMITED',
        message: data?.message || 'Hourly scan limit reached (20/hour). Try again later.',
        items: [],
      };
    }

    if (!res.ok || !data?.ok || !Array.isArray(data.items) || data.items.length === 0) {
      return {
        ok: false,
        errorCode: data?.errorCode || 'SCAN_FAILED',
        message: data?.message || 'No edible ingredients detected. Try a clearer photo or add manually.',
        items: [],
      };
    }

    const items = normalizeScannedItems(data.items);
    return {
      ok: items.length > 0,
      mode: data.mode || 'gemini-2.5-flash',
      message:
        data.message ||
        `Detected ${items.length} ingredient${items.length === 1 ? '' : 's'} with Gemini Vision.`,
      items,
    };
  } catch (err) {
    return {
      ok: false,
      errorCode: 'SCAN_NETWORK_ERROR',
      message: `Scan request failed (${err?.message || 'network error'}). Check /api/scan availability or add manually.`,
      items: [],
    };
  }
}
