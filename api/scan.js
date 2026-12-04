import crypto from 'node:crypto';
import { callGemini } from './_gemini.js';

// Hardened /api/scan handler using server-only GEMINI_API_KEY (never VITE_ prefixed).

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_BASE64_CHARS = 4 * 1024 * 1024; // ~4MB base64 payload cap
const MAX_BODY_BYTES = Math.ceil(MAX_BASE64_CHARS * 1.1) + 16384;
const RATE_LIMIT_MAX = 20;
const GUEST_RATE_LIMIT_MAX = 8;
const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000; // 1 hour

const DEFAULT_ALLOWED_ORIGINS = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
  'http://127.0.0.1:4173',
  'http://localhost:5174',
  'http://127.0.0.1:5174',
  'capacitor://localhost',
  'https://localhost',
  'http://localhost',
  'https://krupaullegaddi.github.io',
];

const GOOGLE_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

const certCache = {
  certs: null,
  expiresAt: 0,
};

// In-memory per-uid sliding window rate limiter
const uidRateBuckets = new Map();

const RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    items: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          name: { type: 'STRING' },
          quantity: { type: 'NUMBER' },
          unit: { type: 'STRING' },
          category: { type: 'STRING' },
          estimatedDaysToExpire: { type: 'INTEGER' },
        },
        required: ['name', 'quantity', 'unit', 'category', 'estimatedDaysToExpire'],
      },
    },
  },
  required: ['items'],
};

function isConfiguredSecret(val = '') {
  const s = String(val || '').trim();
  if (!s) return false;
  return !/^your_/i.test(s) && !/placeholder|example/i.test(s);
}

function getAllowedOrigins(envObj = process.env) {
  const set = new Set(DEFAULT_ALLOWED_ORIGINS);
  const extra = String(envObj.ALLOWED_ORIGINS || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  for (const origin of extra) set.add(origin);
  if (envObj.VERCEL_URL) {
    set.add(`https://${String(envObj.VERCEL_URL).trim()}`);
  }
  return set;
}

function applySecurityHeaders(res, origin, allowedOrigins) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Vary', 'Origin');

  if (origin && allowedOrigins.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Max-Age', '86400');
  }
}

function sendJson(res, statusCode, body) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(body));
}

function decodeBase64Url(str = '') {
  const normalized = str.replace(/-/g, '+').replace(/_/g, '/');
  const pad = normalized.length % 4;
  const padded = pad ? normalized + '='.repeat(4 - pad) : normalized;
  return Buffer.from(padded, 'base64');
}

async function getFirebasePublicCerts() {
  const now = Date.now();
  if (certCache.certs && now < certCache.expiresAt) {
    return certCache.certs;
  }

  const resp = await fetch(GOOGLE_CERTS_URL);
  if (!resp.ok) {
    throw new Error('CERT_FETCH_FAILED');
  }
  const cacheControl = resp.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const maxAgeMs = maxAgeMatch ? Number(maxAgeMatch[1]) * 1000 : 60 * 60 * 1000;
  const certs = await resp.json();

  certCache.certs = certs;
  certCache.expiresAt = now + Math.max(60_000, maxAgeMs);
  return certs;
}

async function verifyFirebaseIdToken(authHeader, projectId) {
  if (!projectId || !isConfiguredSecret(projectId)) {
    return { ok: false, reason: 'AUTH_NOT_CONFIGURED' };
  }
  const match = String(authHeader || '').match(/^Bearer\s+([A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+)$/);
  if (!match) {
    return { ok: false, reason: 'MISSING_TOKEN' };
  }

  const token = match[1];
  const [headerB64, payloadB64, sigB64] = token.split('.');

  let header;
  let payload;
  try {
    header = JSON.parse(decodeBase64Url(headerB64).toString('utf8'));
    payload = JSON.parse(decodeBase64Url(payloadB64).toString('utf8'));
  } catch {
    return { ok: false, reason: 'MALFORMED_TOKEN' };
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (header?.alg !== 'RS256' || typeof header?.kid !== 'string') {
    return { ok: false, reason: 'INVALID_HEADER' };
  }
  if (
    payload?.aud !== projectId ||
    payload?.iss !== `https://securetoken.google.com/${projectId}` ||
    typeof payload?.sub !== 'string' ||
    !payload.sub ||
    payload.sub.length > 128 ||
    typeof payload?.exp !== 'number' ||
    payload.exp <= nowSec ||
    typeof payload?.iat !== 'number' ||
    payload.iat > nowSec + 300
  ) {
    return { ok: false, reason: 'INVALID_CLAIMS' };
  }

  try {
    const certs = await getFirebasePublicCerts();
    const certPem = certs?.[header.kid];
    if (!certPem) {
      return { ok: false, reason: 'UNKNOWN_KID' };
    }

    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${headerB64}.${payloadB64}`);
    verifier.end();

    const sigBuf = decodeBase64Url(sigB64);
    const valid = verifier.verify(certPem, sigBuf);
    if (!valid) {
      return { ok: false, reason: 'BAD_SIGNATURE' };
    }

    return { ok: true, uid: payload.sub };
  } catch {
    return { ok: false, reason: 'VERIFY_ERROR' };
  }
}

function getClientIp(req) {
  const forwarded = req.headers?.['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  const realIp = req.headers?.['x-real-ip'];
  if (typeof realIp === 'string' && realIp.trim()) return realIp.trim();
  // Local dev (Vite middleware) has no proxy headers — fall back to the socket.
  const socketIp = req.socket?.remoteAddress;
  return typeof socketIp === 'string' ? socketIp.trim() : '';
}

function checkRateLimit(key, max = RATE_LIMIT_MAX) {
  const now = Date.now();
  const cutoff = now - RATE_LIMIT_WINDOW_MS;

  if (uidRateBuckets.size > 5000) {
    for (const [bucketKey, stamps] of uidRateBuckets.entries()) {
      const recent = stamps.filter((t) => t > cutoff);
      if (recent.length === 0) uidRateBuckets.delete(bucketKey);
      else uidRateBuckets.set(bucketKey, recent);
    }
  }

  const existing = (uidRateBuckets.get(key) || []).filter((t) => t > cutoff);
  if (existing.length >= max) {
    const oldest = existing[0];
    const retryAfterSec = Math.max(1, Math.ceil((oldest + RATE_LIMIT_WINDOW_MS - now) / 1000));
    uidRateBuckets.set(key, existing);
    return { allowed: false, retryAfterSec };
  }

  existing.push(now);
  uidRateBuckets.set(key, existing);
  return { allowed: true, retryAfterSec: 0 };
}

class PayloadTooLargeError extends Error {
  constructor() {
    super('PAYLOAD_TOO_LARGE');
  }
}

async function readJsonBody(req) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return req.body;
  }
  if (typeof req.body === 'string') {
    if (Buffer.byteLength(req.body, 'utf8') > MAX_BODY_BYTES) {
      throw new PayloadTooLargeError();
    }
    return req.body ? JSON.parse(req.body) : {};
  }

  const chunks = [];
  let totalBytes = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    totalBytes += buf.length;
    if (totalBytes > MAX_BODY_BYTES) {
      throw new PayloadTooLargeError();
    }
    chunks.push(buf);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
}

export async function processScanRequest(payload = {}, apiKey = '') {
  const cleanKey = isConfiguredSecret(apiKey) ? String(apiKey).trim() : '';
  const mimeType = String(payload?.mimeType || '').trim().toLowerCase();
  const rawImage = String(payload?.imageBase64 || '').trim();

  if (!cleanKey) {
    return {
      statusCode: 503,
      body: {
        ok: false,
        errorCode: 'SCAN_UNAVAILABLE',
        message: 'Server Gemini API key is not configured.',
        items: [],
      },
    };
  }

  if (!ALLOWED_MIME_TYPES.has(mimeType)) {
    return {
      statusCode: 415,
      body: {
        ok: false,
        errorCode: 'UNSUPPORTED_MEDIA_TYPE',
        message: 'Only JPEG, PNG, and WebP images are supported.',
        items: [],
      },
    };
  }

  if (!rawImage) {
    return {
      statusCode: 400,
      body: {
        ok: false,
        errorCode: 'NO_IMAGE',
        message: 'No photo supplied for scanning.',
        items: [],
      },
    };
  }

  const cleanBase64 = rawImage.replace(/^data:[^;]+;base64,/, '');
  if (cleanBase64.length > MAX_BASE64_CHARS) {
    return {
      statusCode: 413,
      body: {
        ok: false,
        errorCode: 'PAYLOAD_TOO_LARGE',
        message: 'Image exceeds the 4MB upload limit.',
        items: [],
      },
    };
  }

  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(cleanBase64)) {
    return {
      statusCode: 400,
      body: {
        ok: false,
        errorCode: 'INVALID_IMAGE_DATA',
        message: 'Invalid base64 image payload.',
        items: [],
      },
    };
  }

  const prompt = `Analyze this fridge shelf, ingredient, or grocery receipt photo.
Extract every visible edible ingredient and estimate shelf life (e.g., milk = 3 days, paneer = 4 days, onions = 14 days).
Allowed categories: "Dairy & Eggs", "Produce", "Grains & Noodles", "Pantry & Spices".`;

  try {
    const upstream = await callGemini({
      apiKey: cleanKey,
      timeoutMs: 25000,
      body: {
        contents: [
          {
            parts: [
              { text: prompt },
              {
                inlineData: {
                  mimeType,
                  data: cleanBase64,
                },
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.15,
          responseMimeType: 'application/json',
          responseSchema: RESPONSE_SCHEMA,
        },
      },
    });

    if (!upstream.ok) {
      return {
        statusCode: 502,
        body: {
          ok: false,
          errorCode: 'GEMINI_UPSTREAM_ERROR',
          message: 'Upstream vision service returned an error.',
          items: [],
        },
      };
    }

    const data = upstream.data;
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const parsed = JSON.parse(rawText.replace(/```json|```/gi, '').trim());
    const items = Array.isArray(parsed?.items) ? parsed.items : [];

    return {
      statusCode: 200,
      body: {
        ok: items.length > 0,
        mode: upstream.model,
        message: items.length
          ? `Detected ${items.length} ingredients via Gemini Vision.`
          : 'No edible ingredients detected in photo.',
        items,
      },
    };
  } catch {
    return {
      statusCode: 502,
      body: {
        ok: false,
        errorCode: 'GEMINI_ERROR',
        message: 'Gemini Vision request failed.',
        items: [],
      },
    };
  }
}

export default async function handler(req, res, envOverrides = null) {
  const envObj = envOverrides || process.env;
  const origin = req.headers?.origin ? String(req.headers.origin) : '';
  const allowedOrigins = getAllowedOrigins(envObj);

  applySecurityHeaders(res, origin, allowedOrigins);

  if (origin && !allowedOrigins.has(origin)) {
    sendJson(res, 403, {
      ok: false,
      errorCode: 'CORS_FORBIDDEN',
      message: 'Origin not allowed.',
      items: [],
    });
    return;
  }

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  if (req.method !== 'POST') {
    sendJson(res, 405, {
      ok: false,
      errorCode: 'METHOD_NOT_ALLOWED',
      message: 'Method Not Allowed',
      items: [],
    });
    return;
  }

  const projectId = envObj.FIREBASE_PROJECT_ID || envObj.VITE_FIREBASE_PROJECT_ID || '';
  const authResult = await verifyFirebaseIdToken(req.headers?.authorization, projectId);
  const isAuthed = authResult.ok;
  const guestIp = isAuthed ? '' : getClientIp(req);
  const rateKey = isAuthed ? authResult.uid : guestIp ? `guest:${guestIp}` : '';

  if (!rateKey) {
    sendJson(res, 401, {
      ok: false,
      errorCode: 'UNAUTHORIZED',
      message: 'Scanning is unavailable right now. Sign in or try again later.',
      items: [],
    });
    return;
  }

  const rate = checkRateLimit(rateKey, isAuthed ? RATE_LIMIT_MAX : GUEST_RATE_LIMIT_MAX);
  if (!rate.allowed) {
    res.setHeader('Retry-After', String(rate.retryAfterSec));
    sendJson(res, 429, {
      ok: false,
      errorCode: 'RATE_LIMITED',
      message: isAuthed
        ? 'Hourly scan limit reached (20/hour). Try again later.'
        : `Guest scan limit reached (${GUEST_RATE_LIMIT_MAX}/hour). Sign in for 20 scans per hour.`,
      items: [],
    });
    return;
  }

  let body;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    if (err instanceof PayloadTooLargeError) {
      sendJson(res, 413, {
        ok: false,
        errorCode: 'PAYLOAD_TOO_LARGE',
        message: 'Image exceeds the 4MB upload limit.',
        items: [],
      });
      return;
    }
    sendJson(res, 400, {
      ok: false,
      errorCode: 'INVALID_JSON',
      message: 'Invalid JSON request body.',
      items: [],
    });
    return;
  }

  const apiKey = envObj.GEMINI_API_KEY || '';
  const result = await processScanRequest(body, apiKey);
  sendJson(res, result.statusCode, result.body);
}
