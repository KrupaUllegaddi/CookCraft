# CookCraft

A pixel-art kitchen companion for hostel and small-kitchen cooks. Track what is in your fridge, see what you can actually cook right now, and follow recipes in a step-by-step cook mode with animated pixel scenes.

Built with React 19, Vite, Tailwind CSS 4 and Capacitor (Android), with optional Firebase auth/sync and a grounded Gemini chef assistant.

## Features

- **Fridge tracking** — add, scan, pin and adjust ingredients, with expiry countdowns and a zero-waste rescue view.
- **86 recipes** across breakfast, Indian classics, South Indian, street food, hostel quick meals, sweets and drinks.
- **Quantity-aware matching** — a recipe is "ready" only when you have enough of each ingredient, including unit conversion (g/kg, ml/cups, tsp/tbsp) and substitutes.
- **Crafting table** — drop up to 9 ingredients onto the grid to see what they can become.
- **Cook mode** — full-screen step-by-step instructions, per-step timers, and a small pixel animation chosen from the step's words (sizzling pan, boiling pot, milk filling a glass, stirring, chopping, baking, plating).
- **Chef chat** — grounded assistant that recommends only real recipes from the catalog and returns tappable recipe cards. Works without a fridge list; never blocks on "your fridge is empty".
- **Photo / receipt scan** — Gemini Vision extracts ingredients and estimated shelf life from a photo.
- **Accounts** — email/password and Google sign-in, plus guest mode and a fully offline localStorage mode.
- **Shared rooms** — optional Firestore room sync so roommates can share one fridge and grocery list.
- **8-bit presentation** — pixel borders, sprite icons, Press Start 2P / Silkscreen fonts, sound effects, XP, streaks and achievements.

XP, cooked count and the zero-waste streak are stored locally on purpose and are not synced.

## Tech stack

| Layer | Choice |
| --- | --- |
| UI | React 19, Tailwind CSS 4, custom pixel CSS |
| Build | Vite 8 |
| Auth / sync | Firebase Auth + Cloud Firestore (optional) |
| AI | Google Gemini via serverless endpoints |
| Mobile | Capacitor 8 (Android) |

## Quick start

Requirements: Node.js 20+ and npm.

```bash
git clone https://github.com/KrupaUllegaddi/CookCraft.git
cd CookCraft
npm install
cp .env.example .env      # Windows: copy .env.example .env
npm run dev
```

Open http://localhost:5173. The app runs fully offline with localStorage when no Firebase values are configured, so you can try everything except live AI replies and room sync without any keys.

### Where the API routes run in dev

`vite.config.js` mounts `api/scan.js` and `api/chef-chat.js` as dev middleware, so `/api/*` works from the same Vite server. In production they become serverless functions (for example on Vercel).

## Environment variables

Copy `.env.example` to `.env` and fill in only what you need.

| Variable | Required | Purpose |
| --- | --- | --- |
| `GEMINI_API_KEY` | For AI features | Server-side Gemini key. Never prefix with `VITE_`. |
| `GEMINI_MODEL` | No | Pin a model. Leave empty to use the built-in fallback chain. |
| `ALLOWED_ORIGINS` | No | Extra comma-separated CORS origins for the API routes. |
| `VITE_API_BASE_URL` | No | Deployed API origin for native/APK builds. |
| `VITE_FIREBASE_API_KEY` | For accounts | Firebase Web App config. |
| `VITE_FIREBASE_AUTH_DOMAIN` | For accounts | Firebase Web App config. |
| `VITE_FIREBASE_PROJECT_ID` | For accounts | Also used to verify ID tokens server-side. |
| `VITE_FIREBASE_STORAGE_BUCKET` | For accounts | Firebase Web App config. |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | For accounts | Firebase Web App config. |
| `VITE_FIREBASE_APP_ID` | For accounts | Firebase Web App config. |

`.env` is git-ignored. The Firebase web config values are public identifiers; the Gemini key is server-only and must stay out of the client bundle.

## Firebase setup (optional)

1. Create a Firebase project and add a Web App.
2. Enable **Authentication → Email/Password** and **Google**.
3. Create a **Cloud Firestore** database (keep the `(default)` database ID).
4. Paste `firestore.rules` into **Firestore → Rules** and publish.
5. Add `localhost` and your deployed domain under **Authentication → Settings → Authorized domains**.
6. Put the web config values in `.env` and restart the dev server.

Without these values the app silently falls back to local-only mode.

## AI endpoints

Both routes verify a Firebase ID token, enforce per-user hourly limits, validate payload sizes and keep the Gemini key on the server.

- `POST /api/chef-chat` — accepts the user message, up to 6 history turns, the fridge snapshot and a shortlist of candidate recipes. The model may only return recipe IDs from that shortlist; anything else is filtered out. Falls back to a deterministic local chef if the service is unavailable.
- `POST /api/scan` — accepts a base64 JPEG/PNG/WebP (max ~4 MB) and returns ingredients with quantity, unit, category and estimated days to expire.

Model IDs are resolved through `api/_gemini.js`, which walks a list of current Gemini models so retired IDs and `503` demand spikes do not take the feature offline.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite dev server with API middleware. |
| `npm run build` | Production build into `dist/`. |
| `npm run preview` | Preview the production build. |
| `npm run cap:sync` | Copy the web build into the Android project. |
| `npm run build:apk` | Build the web app and sync Android (then build in Android Studio). |

## Android

```bash
npm run build
npx cap sync android
npx cap open android
```

Build the APK/AAB from Android Studio. For a native build that talks to a deployed backend, set `VITE_API_BASE_URL` before building. Add your deployed domain to Firebase's authorized domains if you use Google sign-in.

## Project structure

```
api/
  _gemini.js          Shared Gemini caller with model fallback
  chef-chat.js        Grounded chef endpoint (auth, rate limit, ID allowlist)
  scan.js             Fridge/receipt vision endpoint
src/
  App.jsx             App shell, state, auth gate, room sync, modal stack
  components/         Screens, modals, sprites, cook-mode scenes
  data/               Ingredient catalog and recipe catalog (86 recipes)
  lib/                Firebase, recipe service, chef client, scanner, sound
  utils/matching.js   Quantity-aware matching, substitutes, deduction
public/dishes/        Pixel dish artwork
firestore.rules       Firestore security rules
vite.config.js        Vite + dev API middleware
```

## Notes

- Recipe images fall back to a generated pixel dish when no artwork exists.
- All motion respects `prefers-reduced-motion`.
- Rooms are scoped per account; switching accounts does not inherit a guest's room code.
- This is a personal project, not published to npm.
