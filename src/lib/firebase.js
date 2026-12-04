import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInAnonymously,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { Capacitor } from '@capacitor/core';
import {
  doc,
  getDoc,
  getFirestore,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env?.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env?.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env?.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: import.meta.env?.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env?.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env?.VITE_FIREBASE_APP_ID || '',
};

const ROOM_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ROOM_CODE_REGEX = /^ROOM-[A-Z0-9]{8,12}$/;

function isConfiguredValue(val = '') {
  const s = String(val || '').trim();
  if (!s) return false;
  return !/^your_/i.test(s) && !/placeholder|example/i.test(s);
}

export function isFirebaseConfigured() {
  return Boolean(
    isConfiguredValue(firebaseConfig.apiKey) &&
      isConfiguredValue(firebaseConfig.projectId) &&
      isConfiguredValue(firebaseConfig.appId)
  );
}

let appInstance = null;
let dbInstance = null;
let authInstance = null;

function getFirebaseServices() {
  if (!isFirebaseConfigured()) return { app: null, db: null, auth: null };
  try {
    if (!appInstance) {
      appInstance = getApps().length ? getApp() : initializeApp(firebaseConfig);
    }
    if (!dbInstance) dbInstance = getFirestore(appInstance);
    if (!authInstance) authInstance = getAuth(appInstance);
    return { app: appInstance, db: dbInstance, auth: authInstance };
  } catch {
    return { app: null, db: null, auth: null };
  }
}

function randomChars(length = 8) {
  const bytes = new Uint8Array(length);
  if (globalThis.crypto?.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += ROOM_ALPHABET[bytes[i] % ROOM_ALPHABET.length];
  }
  return out;
}

export function generateRoomCode() {
  return `ROOM-${randomChars(8)}`;
}

export function isValidRoomCodeFormat(raw = '') {
  return ROOM_CODE_REGEX.test(String(raw || '').trim().toUpperCase());
}

export function normalizeRoomCode(raw = '') {
  const cleaned = String(raw)
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '')
    .slice(0, 17);
  return cleaned || generateRoomCode();
}

export function getOrCreateLocalUid() {
  try {
    const existing = localStorage.getItem('cookcraft_local_uid');
    if (existing) return existing;
    const generated = `local-${randomChars(10).toLowerCase()}`;
    localStorage.setItem('cookcraft_local_uid', generated);
    return generated;
  } catch {
    return `local-${randomChars(10).toLowerCase()}`;
  }
}

export async function getFirebaseIdToken(forceRefresh = false) {
  const { auth } = getFirebaseServices();
  if (!auth) return null;
  try {
    if (auth.currentUser) {
      return await auth.currentUser.getIdToken(forceRefresh);
    }
    const cred = await signInAnonymously(auth);
    return (await cred?.user?.getIdToken?.(forceRefresh)) || null;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Accounts: email/password + Google. Anonymous sign-in is kept as "guest mode".
// ---------------------------------------------------------------------------

const AUTH_ERROR_MESSAGES = {
  'auth/invalid-email': 'That email address does not look right.',
  'auth/missing-email': 'Enter your email address.',
  'auth/missing-password': 'Enter your password.',
  'auth/weak-password': 'Use at least 6 characters for your password.',
  'auth/email-already-in-use': 'An account already exists with this email — try logging in.',
  'auth/invalid-credential': 'Email or password is incorrect.',
  'auth/wrong-password': 'Email or password is incorrect.',
  'auth/user-not-found': 'No account found with that email.',
  'auth/user-disabled': 'This account has been disabled.',
  'auth/too-many-requests': 'Too many attempts. Wait a minute and try again.',
  'auth/network-request-failed': 'Network problem — check your connection.',
  'auth/popup-closed-by-user': 'Google sign-in was closed before finishing.',
  'auth/cancelled-popup-request': 'Google sign-in was cancelled.',
  'auth/popup-blocked': 'Your browser blocked the Google popup. Allow popups and retry.',
  'auth/unauthorized-domain': 'This domain is not authorised in Firebase Auth settings.',
  'auth/operation-not-allowed': 'Enable this sign-in method in the Firebase console first.',
  'auth/configuration-not-found':
    'Sign-in is not set up for this project yet. In Firebase: Authentication → Get started → Sign-in method, then enable Email/Password and Google.',
  'auth/invalid-api-key': 'The Firebase API key is invalid. Check VITE_FIREBASE_API_KEY in .env.',
  'auth/api-key-not-valid':
    'The Firebase API key is invalid. Check VITE_FIREBASE_API_KEY in .env.',
  'auth/app-not-authorized': 'This domain is not authorised for the Firebase API key.',
  'auth/internal-error': 'Firebase had a temporary problem. Try again in a moment.',
  'auth/requires-recent-login': 'For security, sign in again to continue.',
  'auth/web-storage-unsupported': 'Enable cookies/site data for this site and retry.',
  'auth/account-exists-with-different-credential':
    'That email already uses a different sign-in method.',
};

export function authErrorMessage(err) {
  const code = String(err?.code || '');
  return AUTH_ERROR_MESSAGES[code] || err?.message || 'Something went wrong. Please try again.';
}

export function isAuthConfigured() {
  return Boolean(getFirebaseServices().auth);
}

// Fires on every auth change. status: 'offline' | 'signedOut' | 'anonymous' | 'authenticated'
export function subscribeAuthState(onChange) {
  const { auth } = getFirebaseServices();
  if (!auth) {
    onChange?.({ status: 'offline', uid: getOrCreateLocalUid(), user: null });
    return () => {};
  }

  return onAuthStateChanged(auth, (user) => {
    if (!user) {
      onChange?.({ status: 'signedOut', uid: getOrCreateLocalUid(), user: null });
      return;
    }
    onChange?.({
      status: user.isAnonymous ? 'anonymous' : 'authenticated',
      uid: user.uid,
      user,
    });
  });
}

export async function signUpWithEmail({ email, password, displayName = '' }) {
  const { auth } = getFirebaseServices();
  if (!auth) {
    return { ok: false, errorCode: 'AUTH_UNAVAILABLE', message: 'Cloud accounts are not configured.' };
  }
  try {
    const cred = await createUserWithEmailAndPassword(auth, String(email).trim(), password);
    const name = String(displayName || '').trim().slice(0, 32);
    if (name) {
      try {
        await updateProfile(cred.user, { displayName: name });
      } catch {
        // Profile name is cosmetic; the account is still valid.
      }
    }
    return { ok: true, user: cred.user };
  } catch (err) {
    return { ok: false, errorCode: err?.code || 'AUTH_ERROR', message: authErrorMessage(err) };
  }
}

export async function signInWithEmail({ email, password }) {
  const { auth } = getFirebaseServices();
  if (!auth) {
    return { ok: false, errorCode: 'AUTH_UNAVAILABLE', message: 'Cloud accounts are not configured.' };
  }
  try {
    const cred = await signInWithEmailAndPassword(auth, String(email).trim(), password);
    return { ok: true, user: cred.user };
  } catch (err) {
    return { ok: false, errorCode: err?.code || 'AUTH_ERROR', message: authErrorMessage(err) };
  }
}

export async function signInWithGoogle() {
  const { auth } = getFirebaseServices();
  if (!auth) {
    return { ok: false, errorCode: 'AUTH_UNAVAILABLE', message: 'Cloud accounts are not configured.' };
  }

  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });

  // Android WebView cannot host a popup, so always redirect there.
  if (Capacitor.isNativePlatform()) {
    try {
      await signInWithRedirect(auth, provider);
      return { ok: true, redirect: true };
    } catch (err) {
      return { ok: false, errorCode: err?.code || 'AUTH_ERROR', message: authErrorMessage(err) };
    }
  }

  try {
    const cred = await signInWithPopup(auth, provider);
    return { ok: true, user: cred.user };
  } catch (err) {
    const code = String(err?.code || '');
    if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
      try {
        await signInWithRedirect(auth, provider);
        return { ok: true, redirect: true };
      } catch (redirectErr) {
        return {
          ok: false,
          errorCode: redirectErr?.code || 'AUTH_ERROR',
          message: authErrorMessage(redirectErr),
        };
      }
    }
    return { ok: false, errorCode: code || 'AUTH_ERROR', message: authErrorMessage(err) };
  }
}

// Call once on startup to finish a Google redirect sign-in.
export async function completeGoogleRedirect() {
  const { auth } = getFirebaseServices();
  if (!auth) return { ok: false, user: null };
  try {
    const result = await getRedirectResult(auth);
    return { ok: true, user: result?.user || null };
  } catch (err) {
    return { ok: false, user: null, errorCode: err?.code, message: authErrorMessage(err) };
  }
}

export async function sendPasswordReset(email) {
  const { auth } = getFirebaseServices();
  if (!auth) {
    return { ok: false, errorCode: 'AUTH_UNAVAILABLE', message: 'Cloud accounts are not configured.' };
  }
  try {
    await sendPasswordResetEmail(auth, String(email).trim());
    return { ok: true };
  } catch (err) {
    return { ok: false, errorCode: err?.code || 'AUTH_ERROR', message: authErrorMessage(err) };
  }
}

export async function signOutUser() {
  const { auth } = getFirebaseServices();
  if (!auth) return { ok: true };
  try {
    await signOut(auth);
    return { ok: true };
  } catch (err) {
    return { ok: false, message: authErrorMessage(err) };
  }
}

export async function continueAsGuest() {
  const { auth } = getFirebaseServices();
  if (!auth) return { ok: true, offline: true };
  try {
    const cred = await signInAnonymously(auth);
    return { ok: true, user: cred.user };
  } catch (err) {
    return { ok: false, message: authErrorMessage(err) };
  }
}

// Note: XP, zeroWasteStreak, and cookedCount are intentionally local-only (stored in localStorage)
// and are NOT mirrored to users/{uid} in Firestore so client stats stay honest without a callable scorer.
export function subscribeUserProfile(uid, { onRemoteProfile }) {
  const { db } = getFirebaseServices();
  if (!db || !uid || uid.startsWith('local-')) return () => {};

  const ref = doc(db, 'users', uid);
  return onSnapshot(
    ref,
    (snapshot) => {
      if (!snapshot.exists() || snapshot.metadata.hasPendingWrites) return;
      onRemoteProfile?.(snapshot.data() || {});
    },
    () => {}
  );
}

function sanitizeCustomRecipes(raw = []) {
  if (!Array.isArray(raw)) return [];
  return raw
    .slice(0, 30)
    .map((recipe) => {
      if (!recipe || typeof recipe.id !== 'string' || !recipe.id.trim()) return null;
      const title = String(recipe.title || '').trim().slice(0, 80);
      if (!title) return null;
      const minutes = Math.max(1, Math.min(240, Number(recipe.cookTimeMinutes) || 15));
      const ingredients = (Array.isArray(recipe.ingredients) ? recipe.ingredients.slice(0, 20) : [])
        .map((ing) => ({
          key: String(ing?.key || 'ingredient').slice(0, 40),
          name: String(ing?.name || '').slice(0, 50),
          qty: Math.max(0.1, Math.min(10000, Number(ing?.qty) || 1)),
          unit: String(ing?.unit || 'pcs').slice(0, 12),
          sprite: String(ing?.sprite || 'dish').slice(0, 30),
        }))
        .filter((ing) => ing.name);
      const steps = (Array.isArray(recipe.steps) ? recipe.steps.slice(0, 20) : [])
        .map((step) => ({
          text: String(typeof step === 'string' ? step : step?.text || '').slice(0, 400),
          timerSeconds: Math.max(0, Math.min(3600, Math.round(Number(step?.timerSeconds) || 0))),
        }))
        .filter((step) => step.text);
      if (!ingredients.length || !steps.length) return null;
      return {
        id: recipe.id.trim().slice(0, 80),
        title,
        description: String(recipe.description || '').slice(0, 300),
        category: String(recipe.category || 'Custom').slice(0, 32),
        cuisine: String(recipe.cuisine || 'My Kitchen').slice(0, 40),
        source: 'custom',
        customized: true,
        updatedAt: Number(recipe.updatedAt) || Date.now(),
        cookTimeMinutes: minutes,
        cookTimeLabel: `${minutes} min`,
        servings: Math.max(1, Math.min(12, Number(recipe.servings) || 2)),
        xp: Math.max(0, Math.min(500, Number(recipe.xp) || 10)),
        iconSprite: String(recipe.iconSprite || 'dish').slice(0, 30),
        equipment: Array.isArray(recipe.equipment)
          ? recipe.equipment.slice(0, 6).map((eq) => String(eq).slice(0, 30))
          : [],
        nutrition: {
          kcal: Math.max(0, Math.min(5000, Number(recipe.nutrition?.kcal) || 0)),
          protein: String(recipe.nutrition?.protein || '0g').slice(0, 12),
          fat: String(recipe.nutrition?.fat || '0g').slice(0, 12),
          carbs: String(recipe.nutrition?.carbs || '0g').slice(0, 12),
        },
        ingredients,
        steps,
      };
    })
    .filter(Boolean);
}

export async function pushUserProfile(uid, profileData) {
  const { db } = getFirebaseServices();
  if (!db || !uid || uid.startsWith('local-')) return false;
  const safePayload = {
    displayName: String(profileData?.displayName || 'You').slice(0, 32),
    locationId: String(profileData?.locationId || 'hostel').slice(0, 32),
    selectedGear: Array.isArray(profileData?.selectedGear)
      ? profileData.selectedGear.slice(0, 10)
      : [],
    savedRecipeIds: Array.isArray(profileData?.savedRecipeIds)
      ? profileData.savedRecipeIds.slice(0, 100)
      : [],
    roomCode: normalizeRoomCode(profileData?.roomCode),
    updatedAt: serverTimestamp(),
  };

  const customRecipes = sanitizeCustomRecipes(profileData?.customRecipes);
  safePayload.customRecipes = customRecipes;

  try {
    await setDoc(doc(db, 'users', uid), safePayload, { merge: true });
    return true;
  } catch (err) {
    // Older published rules don't list customRecipes. Keep profile sync alive by
    // retrying without it; the custom versions still persist in localStorage.
    const denied =
      err?.code === 'permission-denied' || /insufficient permissions/i.test(String(err?.message || ''));
    if (denied && safePayload.customRecipes) {
      delete safePayload.customRecipes;
      try {
        await setDoc(doc(db, 'users', uid), safePayload, { merge: true });
        return true;
      } catch {
        return false;
      }
    }
    return false;
  }
}

export async function createSharedRoom(roomCode, { uid, displayName, fridge = [], groceryList = [] }) {
  const code = normalizeRoomCode(roomCode);
  const { db } = getFirebaseServices();
  if (!db) {
    return { ok: true, offline: true, code, version: 1 };
  }
  if (!uid || uid.startsWith('local-') || !isValidRoomCodeFormat(code)) {
    return { ok: false, errorCode: 'INVALID_ROOM', message: 'Invalid room code or auth session.' };
  }

  try {
    const ref = doc(db, 'rooms', code);
    const payload = {
      code,
      fridge: Array.isArray(fridge) ? fridge.slice(0, 100) : [],
      groceryList: Array.isArray(groceryList) ? groceryList.slice(0, 100) : [],
      members: { [uid]: String(displayName || 'You').slice(0, 32) },
      lastUpdatedBy: uid,
      version: 1,
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, payload);
    return { ok: true, code, version: 1 };
  } catch {
    return {
      ok: false,
      errorCode: 'ROOM_CREATE_FAILED',
      message: 'Could not create room. Code may already exist.',
    };
  }
}

// Explicit server-checked room join (never creates a missing room on read).
export async function joinSharedRoom(roomCode, { uid, displayName }) {
  const code = normalizeRoomCode(roomCode);
  if (!isValidRoomCodeFormat(code)) {
    return {
      ok: false,
      errorCode: 'INVALID_CODE',
      message: 'Room code must be ROOM- followed by 8+ letters/numbers.',
    };
  }

  const { db } = getFirebaseServices();
  if (!db) {
    return {
      ok: true,
      offline: true,
      code,
      message: `Room ${code} set locally (Firebase offline).`,
    };
  }

  if (!uid || uid.startsWith('local-')) {
    return {
      ok: false,
      errorCode: 'AUTH_REQUIRED',
      message: 'Sign in with Firebase Auth before joining a shared room.',
    };
  }

  const ref = doc(db, 'rooms', code);
  try {
    await updateDoc(ref, {
      [`members.${uid}`]: String(displayName || 'You').slice(0, 32),
      updatedAt: serverTimestamp(),
    });
    return { ok: true, code };
  } catch (err) {
    const errCode = String(err?.code || '').toLowerCase();
    if (errCode.includes('not-found')) {
      return {
        ok: false,
        errorCode: 'NOT_FOUND',
        message: `Room ${code} not found. Check the code or click NEW.`,
      };
    }
    try {
      const snap = await getDoc(ref);
      if (snap.exists() && snap.data()?.members?.[uid]) {
        return { ok: true, code, alreadyMember: true };
      }
    } catch {
      // Fall through to permission error
    }
    return {
      ok: false,
      errorCode: 'JOIN_DENIED',
      message: `Unable to join ${code}.`,
    };
  }
}

export function subscribeSharedRoom(
  roomCode,
  {
    uid,
    displayName,
    initialFridge,
    initialGroceryList,
    autoCreateIfPersonal = false,
    onRemoteData,
    onStatus,
    onVersion,
  }
) {
  const code = normalizeRoomCode(roomCode);
  const { db } = getFirebaseServices();

  if (!db) {
    onStatus?.({
      mode: 'local',
      connected: false,
      code,
      label: 'OFFLINE CACHE',
    });
    return () => {};
  }

  const ref = doc(db, 'rooms', code);
  onStatus?.({
    mode: 'connecting',
    connected: false,
    code,
    label: `SYNCING ${code}...`,
  });

  let createdAttempted = false;

  const unsubscribe = onSnapshot(
    ref,
    (snapshot) => {
      if (!snapshot.exists()) {
        if (autoCreateIfPersonal && !createdAttempted && uid && !uid.startsWith('local-')) {
          createdAttempted = true;
          createSharedRoom(code, {
            uid,
            displayName,
            fridge: initialFridge || [],
            groceryList: initialGroceryList || [],
          }).catch(() => {});
        } else {
          onStatus?.({
            mode: 'local',
            connected: false,
            code,
            label: `ROOM NOT FOUND`,
          });
        }
        return;
      }

      const data = snapshot.data();
      const serverVersion = Number(data?.version) || 1;
      onVersion?.(serverVersion);

      onStatus?.({
        mode: 'firebase',
        connected: true,
        code,
        label: `LIVE: ${code}`,
      });

      if (snapshot.metadata.hasPendingWrites) return;
      if (data?.lastUpdatedBy && data.lastUpdatedBy === uid) return;

      onRemoteData?.({
        fridge: Array.isArray(data?.fridge) ? data.fridge : null,
        groceryList: Array.isArray(data?.groceryList) ? data.groceryList : null,
        members: data?.members && typeof data.members === 'object' ? data.members : null,
        version: serverVersion,
        reloadedFromRoom: true,
      });
    },
    () => {
      onStatus?.({
        mode: 'local',
        connected: false,
        code,
        label: 'OFFLINE CACHE',
      });
    }
  );

  return unsubscribe;
}

// Optimistic version-checked room write to prevent silent concurrent clobbers.
export async function pushSharedRoom(
  roomCode,
  { fridge, groceryList, members, expectedVersion = null },
  uid
) {
  const { db } = getFirebaseServices();
  if (!db || !uid || uid.startsWith('local-')) {
    return { status: 'offline' };
  }
  const code = normalizeRoomCode(roomCode);
  const ref = doc(db, 'rooms', code);

  try {
    return await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) {
        return { status: 'missing' };
      }

      const current = snap.data() || {};
      const serverVersion = Number(current.version) || 1;

      if (
        typeof expectedVersion === 'number' &&
        serverVersion !== expectedVersion &&
        current.lastUpdatedBy &&
        current.lastUpdatedBy !== uid
      ) {
        return {
          status: 'conflict',
          serverVersion,
          remoteData: {
            fridge: Array.isArray(current.fridge) ? current.fridge : [],
            groceryList: Array.isArray(current.groceryList) ? current.groceryList : [],
            members:
              current.members && typeof current.members === 'object' ? current.members : {},
          },
        };
      }

      const nextVersion = serverVersion + 1;
      tx.update(ref, {
        code,
        fridge: Array.isArray(fridge) ? fridge.slice(0, 100) : [],
        groceryList: Array.isArray(groceryList) ? groceryList.slice(0, 100) : [],
        members: members && typeof members === 'object' ? members : current.members,
        lastUpdatedBy: uid,
        version: nextVersion,
        updatedAt: serverTimestamp(),
      });

      return { status: 'ok', version: nextVersion };
    });
  } catch {
    return { status: 'error' };
  }
}
